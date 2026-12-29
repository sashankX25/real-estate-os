import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Image as ImageIcon,
  MapPin,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Route as RouteIcon,
  Save,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Surface } from '@/components/ui/Surface';
import {
  LANDMARK_CATEGORY_META,
  LANDMARK_CATEGORY_ORDER,
  studioDocumentToLandmarks,
  studioDocumentToMapConfig,
} from '@/data/connectivity';
import {
  buildRouteSvgPath,
  clearStudioDocumentLocal,
  findBestInsertIndex,
  loadStudioDocumentLocal,
  roundNormalized,
  saveArtworkLocal,
  saveDestinationsLocal,
  saveRoutesLocal,
  saveStudioDocumentLocal,
  validateStudioImport,
} from '@/lib/connectivity';
import type {
  ConnectivityArtwork,
  ConnectivityDestination,
  ConnectivityRoute,
  ConnectivityStudioDocument,
  LandmarkCategory,
  LandmarkIconKey,
  RouteSmoothingMode,
  SchematicPoint,
} from '@/types';
import { ConnectivityAccordion } from './ConnectivityAccordion';
import { ConnectivityArtworkLayer } from './ConnectivityArtworkLayer';
import { ConnectivitySvgMap } from './ConnectivitySvgMap';
import { LANDMARK_ICON_OPTIONS } from './landmarkIcons';

type StudioTab = 'artwork' | 'destinations' | 'routes' | 'preview';

export interface ConnectivityStudioEditorProps {
  readonly defaultDocument: ConnectivityStudioDocument;
}

const SMOOTHING_OPTIONS: readonly { readonly value: RouteSmoothingMode; readonly label: string }[] = [
  { value: 'sharp', label: 'Sharp' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'smooth', label: 'Smooth' },
];

export function ConnectivityStudioEditor({ defaultDocument }: ConnectivityStudioEditorProps) {
  const projectId = defaultDocument.artwork.projectId;
  const initialLoaded = useMemo(
    () => loadStudioDocumentLocal(projectId, defaultDocument),
    [projectId, defaultDocument],
  );

  const [tab, setTab] = useState<StudioTab>('routes');
  const [artwork, setArtwork] = useState<ConnectivityArtwork>(initialLoaded.artwork);
  const [destinations, setDestinations] = useState<readonly ConnectivityDestination[]>(
    initialLoaded.destinations,
  );
  const [routes, setRoutes] = useState<readonly ConnectivityRoute[]>(initialLoaded.routes);

  const [selectedDestId, setSelectedDestId] = useState<string | null>(
    initialLoaded.destinations[0]?.id ?? null,
  );
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(
    initialLoaded.routes[0]?.id ?? null,
  );
  const [selectedWpIndex, setSelectedWpIndex] = useState<number | null>(null);
  const [drawMode, setDrawMode] = useState<'append' | 'insert' | 'drag'>('append');
  const [placeDestMode, setPlaceDestMode] = useState(false);

  // Route-scoped Undo / Redo stacks
  const [pastRoutes, setPastRoutes] = useState<Array<readonly ConnectivityRoute[]>>([]);
  const [futureRoutes, setFutureRoutes] = useState<Array<readonly ConnectivityRoute[]>>([]);

  // Preview state
  const [previewSelectedId, setPreviewSelectedId] = useState<string | null>(
    initialLoaded.destinations[0]?.id ?? null,
  );
  const [previewHoveredId, setPreviewHoveredId] = useState<string | null>(null);
  const [previewExpanded, setPreviewExpanded] = useState<readonly LandmarkCategory[]>([
    initialLoaded.destinations[0]?.category ?? 'connectivity',
  ]);
  const [replayKey, setReplayKey] = useState(0);

  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const artworkFileRef = useRef<HTMLInputElement>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);
  const dragTargetRef = useRef<
    | { kind: 'project' }
    | { kind: 'destination'; id: string }
    | { kind: 'waypoint'; routeId: string; index: number }
    | null
  >(null);

  const currentDoc: ConnectivityStudioDocument = useMemo(
    () => ({ version: 1, artwork, destinations, routes }),
    [artwork, destinations, routes],
  );
  const mapConfig = useMemo(() => studioDocumentToMapConfig(currentDoc), [currentDoc]);
  const liveLandmarks = useMemo(() => studioDocumentToLandmarks(currentDoc), [currentDoc]);

  const selectedDestination = destinations.find((d) => d.id === selectedDestId) ?? null;
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;

  const commitRoutes = useCallback(
    (nextRoutes: readonly ConnectivityRoute[]) => {
      setPastRoutes((prev) => [...prev.slice(-39), routes]);
      setFutureRoutes([]);
      setRoutes(nextRoutes);
    },
    [routes],
  );

  const handleUndo = useCallback(() => {
    if (pastRoutes.length === 0) return;
    const previous = pastRoutes[pastRoutes.length - 1];
    setPastRoutes((prev) => prev.slice(0, -1));
    setFutureRoutes((prev) => [routes, ...prev.slice(0, 39)]);
    setRoutes(previous);
    setFeedback({ kind: 'success', text: 'Undid last route edit.' });
  }, [pastRoutes, routes]);

  const handleRedo = useCallback(() => {
    if (futureRoutes.length === 0) return;
    const next = futureRoutes[0];
    setFutureRoutes((prev) => prev.slice(1));
    setPastRoutes((prev) => [...prev.slice(-39), routes]);
    setRoutes(next);
    setFeedback({ kind: 'success', text: 'Redid route edit.' });
  }, [futureRoutes, routes]);

  // Keyboard Undo / Redo shortcuts inside Studio
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if ((event.key.toLowerCase() === 'z' && event.shiftKey) || event.key.toLowerCase() === 'y') {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const clientToNormalized = (clientX: number, clientY: number): SchematicPoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: roundNormalized((clientX - rect.left) / rect.width),
      y: roundNormalized((clientY - rect.top) / rect.height),
    };
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const pt = clientToNormalized(event.clientX, event.clientY);
    if (!pt) return;

    if (tab === 'destinations' && placeDestMode) {
      const nextNum = destinations.length + 1;
      const newDest: ConnectivityDestination = {
        id: `dest-${Date.now().toString(36)}`,
        projectId,
        name: `New Destination ${nextNum}`,
        category: 'connectivity',
        icon: 'map-pin',
        position: pt,
        distanceVerified: false,
        description: 'Enter verified distance and travel time manually.',
        isDemoData: true,
        updatedAt: new Date().toISOString(),
      };
      setDestinations((prev) => [...prev, newDest]);
      setSelectedDestId(newDest.id);
      setPlaceDestMode(false);
      setFeedback({ kind: 'success', text: `Placed "${newDest.name}" at (${pt.x.toFixed(3)}, ${pt.y.toFixed(3)}).` });
      return;
    }

    if (tab === 'routes' && selectedRoute && (drawMode === 'append' || drawMode === 'insert')) {
      const nextWaypoints =
        drawMode === 'insert'
          ? (() => {
              const idx = findBestInsertIndex(selectedRoute.waypoints, pt);
              const copy = [...selectedRoute.waypoints];
              copy.splice(idx, 0, pt);
              setSelectedWpIndex(idx);
              return copy;
            })()
          : (() => {
              setSelectedWpIndex(selectedRoute.waypoints.length);
              return [...selectedRoute.waypoints, pt];
            })();

      commitRoutes(
        routes.map((r) =>
          r.id === selectedRoute.id
            ? { ...r, waypoints: nextWaypoints, updatedAt: new Date().toISOString() }
            : r,
        ),
      );
      setReplayKey((k) => k + 1);
    }
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const target = dragTargetRef.current;
    if (!target) return;
    const pt = clientToNormalized(event.clientX, event.clientY);
    if (!pt) return;

    if (target.kind === 'project') {
      setArtwork((prev) => ({ ...prev, projectPoint: pt, updatedAt: new Date().toISOString() }));
    } else if (target.kind === 'destination') {
      setDestinations((prev) =>
        prev.map((d) => (d.id === target.id ? { ...d, position: pt, updatedAt: new Date().toISOString() } : d)),
      );
    } else if (target.kind === 'waypoint') {
      setRoutes((prev) =>
        prev.map((r) => {
          if (r.id !== target.routeId) return r;
          const copy = [...r.waypoints];
          copy[target.index] = pt;
          return { ...r, waypoints: copy, updatedAt: new Date().toISOString() };
        }),
      );
    }
  };

  const handleCanvasPointerUp = () => {
    dragTargetRef.current = null;
  };

  const handleArtworkUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      setFeedback({ kind: 'error', text: 'Unsupported file type. Please upload PNG, JPG, or SVG.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new window.Image();
      img.onload = () => {
        const nextArtwork: ConnectivityArtwork = {
          ...artwork,
          name: file.name,
          imageUrl: dataUrl,
          mimeType: file.type,
          width: img.naturalWidth || 960,
          height: img.naturalHeight || 600,
          isDemoData: false,
          updatedAt: new Date().toISOString(),
        };
        setArtwork(nextArtwork);
        const saved = saveArtworkLocal(projectId, nextArtwork);
        setFeedback(
          saved.ok
            ? { kind: 'success', text: `Loaded "${file.name}" (${nextArtwork.width}×${nextArtwork.height}) and saved locally.` }
            : { kind: 'error', text: saved.error ?? 'Loaded in memory only (local storage full).' },
        );
      };
      img.onerror = () => {
        setFeedback({ kind: 'error', text: 'Could not read image dimensions. Check the file and try again.' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleAddRoute = () => {
    const newRoute: ConnectivityRoute = {
      id: `rt-${Date.now().toString(36)}`,
      projectId,
      name: `Route ${routes.length + 1}`,
      smoothing: 'balanced',
      colorToken: 'copper',
      waypoints: [artwork.projectPoint],
      isDemoData: true,
      updatedAt: new Date().toISOString(),
    };
    commitRoutes([...routes, newRoute]);
    setSelectedRouteId(newRoute.id);
    setSelectedWpIndex(0);
    setDrawMode('append');
    setFeedback({ kind: 'success', text: `Created "${newRoute.name}". Click on the map to add waypoints.` });
  };

  const handleDeleteSelectedWaypoint = () => {
    if (!selectedRoute || selectedWpIndex === null) return;
    if (selectedRoute.waypoints.length <= 1) {
      setFeedback({ kind: 'error', text: 'Route needs at least 1 waypoint (or delete the route).' });
      return;
    }
    const nextWaypoints = selectedRoute.waypoints.filter((_, idx) => idx !== selectedWpIndex);
    commitRoutes(
      routes.map((r) =>
        r.id === selectedRoute.id
          ? { ...r, waypoints: nextWaypoints, updatedAt: new Date().toISOString() }
          : r,
      ),
    );
    setSelectedWpIndex(null);
    setFeedback({ kind: 'success', text: 'Deleted selected waypoint.' });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(currentDoc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectId}-connectivity-studio.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'success', text: 'Exported full Connectivity Studio JSON.' });
  };

  const handleImportJson = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateStudioImport(parsed);
        if (res.error || !res.doc) {
          setFeedback({ kind: 'error', text: res.error ?? 'Invalid JSON.' });
          return;
        }
        setArtwork(res.doc.artwork);
        setDestinations(res.doc.destinations);
        commitRoutes(res.doc.routes);
        setSelectedDestId(res.doc.destinations[0]?.id ?? null);
        setSelectedRouteId(res.doc.routes[0]?.id ?? null);
        setFeedback({ kind: 'success', text: 'Imported Studio JSON cleanly.' });
      } catch {
        setFeedback({ kind: 'error', text: 'Failed to parse JSON file.' });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleSaveAll = () => {
    const res = saveStudioDocumentLocal(currentDoc);
    setFeedback(
      res.ok
        ? { kind: 'success', text: 'Saved artwork, destinations, and routes locally.' }
        : { kind: 'error', text: res.error ?? 'Save failed.' },
    );
  };

  const handleResetDemo = () => {
    clearStudioDocumentLocal(projectId);
    setArtwork(defaultDocument.artwork);
    setDestinations(defaultDocument.destinations);
    setRoutes(defaultDocument.routes);
    setPastRoutes([]);
    setFutureRoutes([]);
    setSelectedDestId(defaultDocument.destinations[0]?.id ?? null);
    setSelectedRouteId(defaultDocument.routes[0]?.id ?? null);
    setSelectedWpIndex(null);
    setFeedback({ kind: 'success', text: 'Reset Studio to labelled demo defaults.' });
  };

  const inputClass =
    'mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  const activeRoutePath = selectedRoute
    ? buildRouteSvgPath(selectedRoute.waypoints, selectedRoute.smoothing, artwork.width, artwork.height)
    : '';

  return (
    <div className="space-y-5">
      {/* Studio Toolbar */}
      <Surface variant="elevated" className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Studio workspace tabs">
          {(
            [
              { id: 'artwork', label: 'Artwork', icon: ImageIcon },
              { id: 'destinations', label: 'Destinations', icon: MapPin },
              { id: 'routes', label: 'Routes', icon: RouteIcon },
              { id: 'preview', label: 'Public Preview', icon: Eye },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id);
                setPlaceDestMode(false);
              }}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border px-3 text-xs font-medium uppercase tracking-[0.09em] transition-colors ${
                tab === id
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={jsonImportRef} type="file" accept="application/json,.json" onChange={handleImportJson} className="hidden" />
          <Button variant="secondary" size="sm" onClick={() => jsonImportRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import JSON</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleSaveAll}>
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save All Local</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleResetDemo}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </Surface>

      {feedback ? (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-sm border px-4 py-2.5 text-xs ${
            feedback.kind === 'error'
              ? 'border-status-sold/30 bg-status-sold-bg text-status-sold'
              : 'border-status-available/30 bg-status-available-bg text-status-available'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Live Public Preview */}
      {tab === 'preview' ? (
        <Surface variant="default" className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <Badge tone="accent">Live Public Viewer Preview</Badge>
            <Button variant="secondary" size="sm" onClick={() => setReplayKey((k) => k + 1)}>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replay Route</span>
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] lg:items-start">
            <ConnectivitySvgMap
              mapConfig={mapConfig}
              landmarks={liveLandmarks}
              selectedLandmarkId={previewSelectedId}
              hoveredLandmarkId={previewHoveredId}
              onSelectLandmark={(lm) => {
                setPreviewSelectedId(lm?.id ?? null);
                if (lm && !previewExpanded.includes(lm.category)) {
                  setPreviewExpanded((prev) => [...prev, lm.category]);
                }
              }}
              onHoverLandmark={(id) => setPreviewHoveredId(id)}
              isDemoData={artwork.isDemoData}
              replayKey={replayKey}
            />
            <ConnectivityAccordion
              landmarks={liveLandmarks}
              expandedCategories={previewExpanded}
              onToggleCategory={(cat) =>
                setPreviewExpanded((prev) =>
                  prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
                )
              }
              selectedLandmarkId={previewSelectedId}
              hoveredLandmarkId={previewHoveredId}
              onSelectLandmark={(lm) => {
                setPreviewSelectedId(lm.id);
                if (!previewExpanded.includes(lm.category)) {
                  setPreviewExpanded((prev) => [...prev, lm.category]);
                }
              }}
              onHoverLandmark={(id) => setPreviewHoveredId(id)}
            />
          </div>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Authoring Canvas */}
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span className="font-mono uppercase tracking-[0.1em]">
                {tab === 'artwork'
                  ? 'Drag the forest-green origin marker to set project location'
                  : tab === 'destinations'
                    ? placeDestMode
                      ? 'Click map to place new destination marker'
                      : 'Drag destination markers directly to reposition'
                    : drawMode === 'append'
                      ? 'Click canvas to append waypoints · Drag dots to adjust'
                      : drawMode === 'insert'
                        ? 'Click near route segment to insert waypoint'
                        : 'Drag waypoints or project origin to adjust'}
              </span>
              <Badge tone="neutral">
                {artwork.width}×{artwork.height} · {artwork.isDemoData ? 'Demo Artwork' : 'Custom Artwork'}
              </Badge>
            </div>

            <div className="overflow-hidden rounded-sm border border-border-strong bg-[#F5F1E8]">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${artwork.width} ${artwork.height}`}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`block w-full select-none ${
                  (tab === 'destinations' && placeDestMode) ||
                  (tab === 'routes' && (drawMode === 'append' || drawMode === 'insert'))
                    ? 'cursor-crosshair'
                    : 'cursor-default'
                }`}
                style={{ aspectRatio: `${artwork.width} / ${artwork.height}` }}
              >
                <defs>
                  <pattern id="re-carto-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                    <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#DBD4C6" strokeWidth="0.7" />
                  </pattern>
                </defs>

                <ConnectivityArtworkLayer
                  mapConfig={mapConfig}
                  width={artwork.width}
                  height={artwork.height}
                />

                {/* Dimmed non-selected routes for context */}
                {routes.map((route) => {
                  if (route.id === selectedRouteId) return null;
                  const path = buildRouteSvgPath(route.waypoints, route.smoothing, artwork.width, artwork.height);
                  return (
                    <path
                      key={route.id}
                      d={path}
                      fill="none"
                      stroke="#46545B"
                      strokeWidth="2.5"
                      strokeOpacity="0.28"
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Active route path preview */}
                {selectedRoute && activeRoutePath ? (
                  <g key={`${selectedRoute.id}-${replayKey}`}>
                    <path
                      d={activeRoutePath}
                      pathLength={1}
                      fill="none"
                      stroke="#C99A44"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeOpacity="0.3"
                      className="re-route-draw"
                    />
                    <path
                      d={activeRoutePath}
                      pathLength={1}
                      fill="none"
                      stroke="#9B6E1F"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                      className="re-route-draw"
                    />
                    <path
                      d={activeRoutePath}
                      pathLength={1}
                      fill="none"
                      stroke="#FAF8F4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="re-route-travel"
                    />
                  </g>
                ) : null}

                {/* Waypoint handles when editing routes */}
                {tab === 'routes' && selectedRoute
                  ? selectedRoute.waypoints.map((wp, idx) => {
                      const isSel = idx === selectedWpIndex;
                      return (
                        <g
                          key={`wp-${idx}`}
                          transform={`translate(${wp.x * artwork.width}, ${wp.y * artwork.height})`}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            setSelectedWpIndex(idx);
                            svgRef.current?.setPointerCapture(event.pointerId);
                            dragTargetRef.current = {
                              kind: 'waypoint',
                              routeId: selectedRoute.id,
                              index: idx,
                            };
                          }}
                          className="cursor-move"
                        >
                          <circle
                            r={isSel ? 10 : 7.5}
                            fill={isSel ? '#9B6E1F' : '#FAF8F4'}
                            stroke="#1A3128"
                            strokeWidth={isSel ? 2.5 : 2}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="8.5"
                            fontWeight="700"
                            fill={isSel ? '#FAF8F4' : '#1A3128'}
                            fontFamily="JetBrains Mono, ui-monospace, monospace"
                            style={{ pointerEvents: 'none' }}
                          >
                            {idx + 1}
                          </text>
                        </g>
                      );
                    })
                  : null}

                {/* Destination markers */}
                {destinations.map((dest) => {
                  const meta = LANDMARK_CATEGORY_META[dest.category];
                  const isSel = dest.id === selectedDestId;
                  return (
                    <g
                      key={dest.id}
                      transform={`translate(${dest.position.x * artwork.width}, ${dest.position.y * artwork.height})`}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        setSelectedDestId(dest.id);
                        if (tab === 'destinations') {
                          svgRef.current?.setPointerCapture(event.pointerId);
                          dragTargetRef.current = { kind: 'destination', id: dest.id };
                        }
                      }}
                      className={tab === 'destinations' ? 'cursor-move' : 'cursor-pointer'}
                      opacity={tab === 'routes' ? 0.6 : 1}
                    >
                      <circle
                        r={isSel ? 15 : 12}
                        fill={meta.color}
                        stroke={isSel ? '#D5B26E' : '#FAF8F4'}
                        strokeWidth={isSel ? 3 : 2}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#FAF8F4"
                        fontSize="9"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        style={{ pointerEvents: 'none' }}
                      >
                        {meta.shortCode}
                      </text>
                    </g>
                  );
                })}

                {/* Project Origin Anchor */}
                <g
                  transform={`translate(${artwork.projectPoint.x * artwork.width}, ${artwork.projectPoint.y * artwork.height})`}
                  onPointerDown={(event) => {
                    if (tab !== 'artwork') return;
                    event.stopPropagation();
                    svgRef.current?.setPointerCapture(event.pointerId);
                    dragTargetRef.current = { kind: 'project' };
                  }}
                  className={tab === 'artwork' ? 'cursor-move' : 'cursor-default'}
                >
                  <circle r="18" fill="#1A3128" stroke="#FAF8F4" strokeWidth="3" />
                  <circle r="5.5" fill="#D5B26E" />
                </g>
              </svg>
            </div>
          </div>

          {/* Right Authoring Inspector Panel */}
          <Surface variant="elevated" className="space-y-4 lg:col-span-4">
            {tab === 'artwork' ? (
              <>
                <div className="border-b border-border pb-3">
                  <h2 className="font-display text-2xl font-medium text-ink">Map Artwork</h2>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Upload PNG, JPG, or SVG artwork, or keep the clearly labelled demo schematic.
                  </p>
                </div>

                <input
                  ref={artworkFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg"
                  onChange={handleArtworkUpload}
                  className="hidden"
                />

                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" size="sm" onClick={() => artworkFileRef.current?.click()}>
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Artwork</span>
                  </Button>
                  {artwork.imageUrl ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setArtwork({
                          ...defaultDocument.artwork,
                          projectLabel: artwork.projectLabel,
                          projectPoint: artwork.projectPoint,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                    >
                      Use Demo Map
                    </Button>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="art-label" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Project Origin Label
                  </label>
                  <input
                    id="art-label"
                    value={artwork.projectLabel}
                    onChange={(e) => setArtwork((p) => ({ ...p, projectLabel: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="art-px" className="block font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      Origin X (0–1)
                    </label>
                    <input
                      id="art-px"
                      type="number"
                      step={0.01}
                      min={0}
                      max={1}
                      value={artwork.projectPoint.x}
                      onChange={(e) =>
                        setArtwork((p) => ({
                          ...p,
                          projectPoint: { ...p.projectPoint, x: roundNormalized(Number(e.target.value) || 0) },
                        }))
                      }
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                  <div>
                    <label htmlFor="art-py" className="block font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      Origin Y (0–1)
                    </label>
                    <input
                      id="art-py"
                      type="number"
                      step={0.01}
                      min={0}
                      max={1}
                      value={artwork.projectPoint.y}
                      onChange={(e) =>
                        setArtwork((p) => ({
                          ...p,
                          projectPoint: { ...p.projectPoint, y: roundNormalized(Number(e.target.value) || 0) },
                        }))
                      }
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={Boolean(artwork.showRegionalInset ?? true)}
                    onChange={(e) => setArtwork((p) => ({ ...p, showRegionalInset: e.target.checked }))}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Show optional regional overview inset when zoomed</span>
                </label>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const res = saveArtworkLocal(projectId, artwork);
                    setFeedback(
                      res.ok
                        ? { kind: 'success', text: 'Saved artwork config locally.' }
                        : { kind: 'error', text: res.error ?? 'Save failed.' },
                    );
                  }}
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Artwork</span>
                </Button>
              </>
            ) : null}

            {tab === 'destinations' ? (
              <>
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h2 className="font-display text-2xl font-medium text-ink">Destinations</h2>
                  <Button
                    variant={placeDestMode ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setPlaceDestMode((v) => !v)}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{placeDestMode ? 'Cancel' : 'Add'}</span>
                  </Button>
                </div>

                <select
                  aria-label="Select destination to edit"
                  value={selectedDestId ?? ''}
                  onChange={(e) => setSelectedDestId(e.target.value || null)}
                  className={inputClass}
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({LANDMARK_CATEGORY_META[d.category].label})
                    </option>
                  ))}
                </select>

                {selectedDestination ? (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="dest-name" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Name
                      </label>
                      <input
                        id="dest-name"
                        value={selectedDestination.name}
                        onChange={(e) =>
                          setDestinations((prev) =>
                            prev.map((d) => (d.id === selectedDestination.id ? { ...d, name: e.target.value } : d)),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="dest-cat" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                          Category
                        </label>
                        <select
                          id="dest-cat"
                          value={selectedDestination.category}
                          onChange={(e) =>
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, category: e.target.value as LandmarkCategory }
                                  : d,
                              ),
                            )
                          }
                          className={inputClass}
                        >
                          {LANDMARK_CATEGORY_ORDER.map((cat) => (
                            <option key={cat} value={cat}>
                              {LANDMARK_CATEGORY_META[cat].label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="dest-icon" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                          Icon
                        </label>
                        <select
                          id="dest-icon"
                          value={selectedDestination.icon}
                          onChange={(e) =>
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, icon: e.target.value as LandmarkIconKey }
                                  : d,
                              ),
                            )
                          }
                          className={inputClass}
                        >
                          {LANDMARK_ICON_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="dest-km" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                          Distance (km)
                        </label>
                        <input
                          id="dest-km"
                          type="number"
                          step={0.1}
                          min={0}
                          value={selectedDestination.distanceKm ?? ''}
                          onChange={(e) =>
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, distanceKm: e.target.value === '' ? undefined : Number(e.target.value) }
                                  : d,
                              ),
                            )
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="dest-min" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                          Time (min)
                        </label>
                        <input
                          id="dest-min"
                          type="number"
                          step={1}
                          min={0}
                          value={selectedDestination.driveTimeMinutes ?? ''}
                          onChange={(e) =>
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, driveTimeMinutes: e.target.value === '' ? undefined : Number(e.target.value) }
                                  : d,
                              ),
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedDestination.distanceVerified)}
                        onChange={(e) =>
                          setDestinations((prev) =>
                            prev.map((d) =>
                              d.id === selectedDestination.id
                                ? { ...d, distanceVerified: e.target.checked }
                                : d,
                            ),
                          )
                        }
                        className="h-4 w-4 accent-brand"
                      />
                      <span>Verified admin-entered distance/time</span>
                    </label>

                    <div>
                      <label htmlFor="dest-route" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Associated Route
                      </label>
                      <select
                        id="dest-route"
                        value={selectedDestination.routeId ?? ''}
                        onChange={(e) =>
                          setDestinations((prev) =>
                            prev.map((d) =>
                              d.id === selectedDestination.id
                                ? { ...d, routeId: e.target.value || undefined }
                                : d,
                            ),
                          )
                        }
                        className={inputClass}
                      >
                        <option value="">None (fallback curve)</option>
                        {routes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="dest-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Description
                      </label>
                      <textarea
                        id="dest-desc"
                        rows={2}
                        value={selectedDestination.description ?? ''}
                        onChange={(e) =>
                          setDestinations((prev) =>
                            prev.map((d) =>
                              d.id === selectedDestination.id ? { ...d, description: e.target.value } : d,
                            ),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="flex flex-wrap justify-between gap-2 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-status-sold hover:bg-status-sold-bg"
                        onClick={() => {
                          setDestinations((prev) => prev.filter((d) => d.id !== selectedDestination.id));
                          setSelectedDestId(null);
                          setFeedback({ kind: 'success', text: `Deleted "${selectedDestination.name}".` });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const res = saveDestinationsLocal(projectId, destinations);
                          setFeedback(
                            res.ok
                              ? { kind: 'success', text: 'Saved destinations locally.' }
                              : { kind: 'error', text: res.error ?? 'Save failed.' },
                          );
                        }}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Destinations</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}

            {tab === 'routes' ? (
              <>
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h2 className="font-display text-2xl font-medium text-ink">Route Editor</h2>
                  <Button variant="secondary" size="sm" onClick={handleAddRoute}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>New Route</span>
                  </Button>
                </div>

                <select
                  aria-label="Select route to edit"
                  value={selectedRouteId ?? ''}
                  onChange={(e) => {
                    setSelectedRouteId(e.target.value || null);
                    setSelectedWpIndex(null);
                    setReplayKey((k) => k + 1);
                  }}
                  className={inputClass}
                >
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.waypoints.length} pts · {r.smoothing})
                    </option>
                  ))}
                </select>

                {selectedRoute ? (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="rt-name" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Route Name
                      </label>
                      <input
                        id="rt-name"
                        value={selectedRoute.name}
                        onChange={(e) =>
                          setRoutes((prev) =>
                            prev.map((r) => (r.id === selectedRoute.id ? { ...r, name: e.target.value } : r)),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    {/* Smoothing mode */}
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Corner Smoothing
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-sm border border-border-strong bg-surface-muted p-0.5">
                        {SMOOTHING_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              commitRoutes(
                                routes.map((r) =>
                                  r.id === selectedRoute.id
                                    ? { ...r, smoothing: opt.value, updatedAt: new Date().toISOString() }
                                    : r,
                                ),
                              );
                              setReplayKey((k) => k + 1);
                            }}
                            className={`cursor-pointer rounded-xs py-1.5 text-xs font-medium transition-colors ${
                              selectedRoute.smoothing === opt.value
                                ? 'bg-brand text-ink-inverse'
                                : 'text-ink-secondary hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-ink-muted">
                        Corner-clamped Bezier curves stay strictly along the road envelope.
                      </p>
                    </div>

                    {/* Click mode */}
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'append', label: 'Append Pt' },
                          { id: 'insert', label: 'Insert Pt' },
                          { id: 'drag', label: 'Drag Only' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setDrawMode(m.id)}
                          className={`cursor-pointer rounded-sm border px-2.5 py-1 text-xs font-medium ${
                            drawMode === m.id
                              ? 'border-brand bg-brand-soft text-brand'
                              : 'border-border-strong bg-surface text-ink-secondary'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* Undo / Redo / Replay / Delete waypoint */}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={pastRoutes.length === 0}
                        onClick={handleUndo}
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Undo</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={futureRoutes.length === 0}
                        onClick={handleRedo}
                      >
                        <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Redo</span>
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setReplayKey((k) => k + 1)}>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Preview</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={selectedWpIndex === null}
                        onClick={handleDeleteSelectedWaypoint}
                        className="text-status-sold hover:bg-status-sold-bg"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Del Pt</span>
                      </Button>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <span className="font-mono text-[11px] text-ink-muted">
                        {selectedRoute.waypoints.length} waypoints
                      </span>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          const res = saveRoutesLocal(projectId, routes);
                          setFeedback(
                            res.ok
                              ? { kind: 'success', text: `Saved ${routes.length} routes independently.` }
                              : { kind: 'error', text: res.error ?? 'Save failed.' },
                          );
                        }}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Routes</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </Surface>
        </div>
      )}
    </div>
  );
}
