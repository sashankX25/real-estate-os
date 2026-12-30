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
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  Image as ImageIcon,
  Link2,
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
  ARTWORK_UPLOAD_LIMITS,
  blobToDataUrl,
  buildRouteSvgPath,
  clearArtworkBlobAndSaveMeta,
  clearStudioDocumentAll,
  computeNormalizedBounds,
  createOffsetMidpoint,
  dataUrlToBlob,
  findBestInsertIndex,
  formatBytes,
  getArtworkBlob,
  getRouteTurnDiagnostics,
  hydrateArtworkFromStorage,
  loadStudioDocumentLocal,
  roundNormalized,
  saveArtworkLocal,
  saveArtworkWithBlob,
  saveDestinationsLocal,
  saveRoutesLocal,
  saveStudioDocumentConsistent,
  stripInlineImageUrl,
  validateAndMeasureArtworkBlob,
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
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ConnectivityAccordion } from './ConnectivityAccordion';
import { ConnectivityArtworkLayer } from './ConnectivityArtworkLayer';
import { ConnectivitySvgMap } from './ConnectivitySvgMap';
import { LANDMARK_ICON_OPTIONS } from './landmarkIcons';
import { useConnectivityTour } from './useConnectivityTour';

function StudioLivePreview({
  mapConfig,
  landmarks,
  isDemoData,
  replayKey,
}: {
  readonly mapConfig: ReturnType<typeof studioDocumentToMapConfig>;
  readonly landmarks: ReturnType<typeof studioDocumentToLandmarks>;
  readonly isDemoData: boolean;
  readonly replayKey: number;
}) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const tour = useConnectivityTour({
    landmarks,
    intervalMs: 4500,
    reducedMotion,
    containerRef,
    autoStart: true,
  });
  const expandedCategories = useMemo(
    () => (tour.expandedCategory ? [tour.expandedCategory] : []),
    [tour.expandedCategory],
  );
  const baseLandmarkId = tour.lockedLandmarkId ?? tour.tourSequence[tour.tourIndex]?.id ?? null;

  return (
    <div
      ref={containerRef}
      className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.72fr)_minmax(310px,0.92fr)] lg:items-start"
    >
      <ConnectivitySvgMap
        mapConfig={mapConfig}
        landmarks={tour.tourSequence}
        selectedLandmarkId={baseLandmarkId}
        hoveredLandmarkId={tour.hoveredLandmarkId}
        selectionMode={tour.mode}
        onSelectLandmark={tour.selectLandmark}
        onHoverLandmark={tour.hoverLandmark}
        onUnlockAndResume={tour.clearLockAndResume}
        isDemoData={isDemoData}
        replayKey={replayKey}
      />
      <ConnectivityAccordion
        landmarks={tour.tourSequence}
        expandedCategories={expandedCategories}
        onToggleCategory={tour.toggleCategory}
        selectedLandmarkId={baseLandmarkId}
        hoveredLandmarkId={tour.hoveredLandmarkId}
        onSelectLandmark={tour.selectLandmark}
        onHoverLandmark={tour.hoverLandmark}
        tourControls={{
          isPlaying: tour.isPlaying,
          isEffectivePlaying: tour.isEffectivePlaying,
          progress: tour.progress,
          currentIndex: tour.tourIndex,
          totalCount: tour.tourSequence.length,
          mode: tour.mode,
          onTogglePlayPause: tour.togglePlayPause,
          onNext: tour.nextDestination,
        }}
      />
    </div>
  );
}

type StudioTab = 'artwork' | 'destinations' | 'routes' | 'preview';

export interface ConnectivityStudioEditorProps {
  readonly defaultDocument: ConnectivityStudioDocument;
}

const SMOOTHING_OPTIONS: readonly { readonly value: RouteSmoothingMode; readonly label: string }[] = [
  { value: 'sharp', label: 'Sharp' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'smooth', label: 'Smooth' },
];

/** Renders a live bounding-box-fitted mini SVG preview comparing one smoothing mode. */
function RouteModePreviewThumbnail({
  waypoints,
  mode,
  smoothingScale,
  active,
  onSelect,
  label,
}: {
  readonly waypoints: readonly SchematicPoint[];
  readonly mode: RouteSmoothingMode;
  readonly smoothingScale: number;
  readonly active: boolean;
  readonly onSelect: () => void;
  readonly label: string;
}) {
  const thumbW = 104;
  const thumbH = 44;
  const d = useMemo(() => {
    if (waypoints.length < 2) return '';
    const bounds = computeNormalizedBounds(waypoints);
    if (!bounds) return '';
    const pad = 7;
    const spanX = Math.max(0.04, bounds.maxX - bounds.minX);
    const spanY = Math.max(0.04, bounds.maxY - bounds.minY);
    const fitScale = Math.min((thumbW - pad * 2) / spanX, (thumbH - pad * 2) / spanY);
    const offsetX = (thumbW - spanX * fitScale) / 2 - bounds.minX * fitScale;
    const offsetY = (thumbH - spanY * fitScale) / 2 - bounds.minY * fitScale;
    const mapped = waypoints.map((pt) => ({
      x: (pt.x * fitScale + offsetX) / thumbW,
      y: (pt.y * fitScale + offsetY) / thumbH,
    }));
    return buildRouteSvgPath(mapped, mode, thumbW, thumbH, smoothingScale);
  }, [waypoints, mode, smoothingScale]);

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={`group flex cursor-pointer flex-col items-center gap-1 rounded-sm border p-1.5 transition-colors ${
        active
          ? 'border-brand bg-brand-soft/60 text-brand'
          : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
      }`}
    >
      <svg
        viewBox={`0 0 ${thumbW} ${thumbH}`}
        className="h-10 w-full rounded-xs bg-[#F5F1E8]"
        aria-hidden="true"
      >
        {d ? (
          <>
            <path
              d={d}
              fill="none"
              stroke="#C99A44"
              strokeWidth="4.5"
              strokeOpacity="0.28"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={d}
              fill="none"
              stroke={active ? '#1A3128' : '#9B6E1F'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <line
            x1="14"
            y1="22"
            x2="90"
            y2="22"
            stroke="#9B6E1F"
            strokeWidth="1.5"
            strokeDasharray="3 4"
            strokeOpacity="0.45"
          />
        )}
      </svg>
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em]">{label}</span>
    </button>
  );
}

export function ConnectivityStudioEditor({ defaultDocument }: ConnectivityStudioEditorProps) {
  const reducedMotion = useReducedMotion();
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
  const [artworkHydrating, setArtworkHydrating] = useState(
    Boolean(
      initialLoaded.artwork.artworkBlobKey ||
        initialLoaded.artwork.imageUrl?.startsWith('data:image/'),
    ),
  );

  const [selectedDestId, setSelectedDestId] = useState<string | null>(
    initialLoaded.destinations[0]?.id ?? null,
  );
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(
    initialLoaded.routes[0]?.id ?? null,
  );
  const [selectedWpIndex, setSelectedWpIndex] = useState<number | null>(null);
  const [drawMode, setDrawMode] = useState<'append' | 'insert' | 'drag'>('append');
  const [placeDestMode, setPlaceDestMode] = useState(false);
  const [showWaypointsList, setShowWaypointsList] = useState(false);
  const [dirty, setDirty] = useState<{ artwork: boolean; destinations: boolean; routes: boolean }>({
    artwork: false,
    destinations: false,
    routes: false,
  });

  // Route-scoped Undo / Redo stacks
  const [pastRoutes, setPastRoutes] = useState<Array<readonly ConnectivityRoute[]>>([]);
  const [futureRoutes, setFutureRoutes] = useState<Array<readonly ConnectivityRoute[]>>([]);

  const [replayKey, setReplayKey] = useState(0);

  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const artworkFileRef = useRef<HTMLInputElement>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);
  const artworkBlobRef = useRef<Blob | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const dragRoutesSnapshotRef = useRef<readonly ConnectivityRoute[] | null>(null);
  const dragMovedRef = useRef(false);
  const dragTargetRef = useRef<
    | { kind: 'project' }
    | { kind: 'destination'; id: string }
    | { kind: 'waypoint'; routeId: string; index: number }
    | null
  >(null);

  const replaceActiveObjectUrl = useCallback((nextUrl: string | null) => {
    const prev = activeObjectUrlRef.current;
    activeObjectUrlRef.current = nextUrl;
    if (prev && prev !== nextUrl && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
  }, []);

  // Hydrate artwork Blob from IndexedDB (and migrate any legacy Base64 entry once).
  useEffect(() => {
    const baseArt = initialLoaded.artwork;
    const needsHydration =
      Boolean(baseArt.artworkBlobKey) ||
      Boolean(baseArt.imageUrl && baseArt.imageUrl.startsWith('data:image/'));
    if (!needsHydration) {
      setArtworkHydrating(false);
      return;
    }

    let cancelled = false;
    void hydrateArtworkFromStorage(baseArt, defaultDocument.artwork).then((res) => {
      if (cancelled) {
        if (res.objectUrl) URL.revokeObjectURL(res.objectUrl);
        return;
      }
      artworkBlobRef.current = res.blob;
      replaceActiveObjectUrl(res.objectUrl);
      setArtwork(res.artwork);
      setArtworkHydrating(false);

      if (res.missingBlob) {
        setFeedback({
          kind: 'error',
          text: `Stored artwork blob was missing from IndexedDB. Preserved saved dimensions (${res.artwork.width}×${res.artwork.height} px) so routes stay aligned — please re-upload artwork or import JSON.`,
        });
      } else if (res.migratedLegacyBase64) {
        setFeedback({
          kind: 'success',
          text: 'Migrated legacy Base64 artwork into IndexedDB Blob storage.',
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [initialLoaded.artwork, defaultDocument.artwork, replaceActiveObjectUrl]);

  // Clean up active object URL on unmount.
  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  const currentDoc: ConnectivityStudioDocument = useMemo(
    () => ({ version: 1, artwork, destinations, routes }),
    [artwork, destinations, routes],
  );
  const mapConfig = useMemo(() => studioDocumentToMapConfig(currentDoc), [currentDoc]);
  const liveLandmarks = useMemo(() => studioDocumentToLandmarks(currentDoc), [currentDoc]);

  const selectedDestination = destinations.find((d) => d.id === selectedDestId) ?? null;
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;
  const hasUnsavedChanges = dirty.artwork || dirty.destinations || dirty.routes;

  const routeLinkAudit = useMemo(() => {
    const destById = new Map(destinations.map((d) => [d.id, d]));
    const routeById = new Map(routes.map((r) => [r.id, r]));
    const destinationsForRoute = new Map<string, ConnectivityDestination[]>();
    for (const d of destinations) {
      if (d.routeId && routeById.has(d.routeId)) {
        const list = destinationsForRoute.get(d.routeId) ?? [];
        list.push(d);
        destinationsForRoute.set(d.routeId, list);
      }
    }
    for (const r of routes) {
      if (r.destinationId) {
        const d = destById.get(r.destinationId);
        if (d) {
          const list = destinationsForRoute.get(r.id) ?? [];
          if (!list.some((x) => x.id === d.id)) {
            list.push(d);
            destinationsForRoute.set(r.id, list);
          }
        }
      }
    }
    const unlinkedLandmarks = liveLandmarks.filter((lm) => lm.routeStatus !== 'linked');
    const exactNameMatches = unlinkedLandmarks
      .map((lm) => {
        const norm = lm.name.trim().toLowerCase();
        const match = routes.find((r) => r.name.trim().toLowerCase() === norm && r.waypoints.length >= 2);
        return match ? { destId: lm.id, destName: lm.name, routeId: match.id, routeName: match.name } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      destinationsForRoute,
      unlinkedLandmarks,
      exactNameMatches,
    };
  }, [destinations, routes, liveLandmarks]);

  const commitRoutes = useCallback(
    (nextRoutes: readonly ConnectivityRoute[]) => {
      setPastRoutes((prev) => [...prev.slice(-39), routes]);
      setFutureRoutes([]);
      setRoutes(nextRoutes);
      setDirty((d) => ({ ...d, routes: true }));
    },
    [routes],
  );

  const handleUndo = useCallback(() => {
    if (pastRoutes.length === 0) return;
    const previous = pastRoutes[pastRoutes.length - 1];
    setPastRoutes((prev) => prev.slice(0, -1));
    setFutureRoutes((prev) => [routes, ...prev.slice(0, 39)]);
    setRoutes(previous);
    setDirty((d) => ({ ...d, routes: true }));
    setFeedback({ kind: 'success', text: 'Undid last route edit (remember to save).' });
  }, [pastRoutes, routes]);

  const handleRedo = useCallback(() => {
    if (futureRoutes.length === 0) return;
    const next = futureRoutes[0];
    setFutureRoutes((prev) => prev.slice(1));
    setPastRoutes((prev) => [...prev.slice(-39), routes]);
    setRoutes(next);
    setDirty((d) => ({ ...d, routes: true }));
    setFeedback({ kind: 'success', text: 'Redid route edit (remember to save).' });
  }, [futureRoutes, routes]);

  const handleLinkDestinationToRoute = useCallback(
    (destId: string, routeId: string | undefined) => {
      const now = new Date().toISOString();
      setDestinations((prev) =>
        prev.map((d) => (d.id === destId ? { ...d, routeId, updatedAt: now } : d)),
      );
      setRoutes((prev) =>
        prev.map((r) => {
          if (routeId && r.id === routeId) {
            return { ...r, destinationId: destId, updatedAt: now };
          }
          if (r.destinationId === destId && r.id !== routeId) {
            return { ...r, destinationId: undefined, updatedAt: now };
          }
          return r;
        }),
      );
      setDirty((d) => ({ ...d, destinations: true, routes: true }));
    },
    [],
  );

  const handleLinkRouteToDestination = useCallback(
    (routeId: string, destId: string | undefined) => {
      const now = new Date().toISOString();
      setRoutes((prev) =>
        prev.map((r) => (r.id === routeId ? { ...r, destinationId: destId, updatedAt: now } : r)),
      );
      setDestinations((prev) =>
        prev.map((d) => {
          if (destId && d.id === destId) {
            return { ...d, routeId, updatedAt: now };
          }
          if (d.routeId === routeId && d.id !== destId) {
            return { ...d, routeId: undefined, updatedAt: now };
          }
          return d;
        }),
      );
      setDirty((d) => ({ ...d, destinations: true, routes: true }));
    },
    [],
  );

  const handleMatchByExactName = useCallback(() => {
    const matches = routeLinkAudit.exactNameMatches;
    if (matches.length === 0) return;
    const now = new Date().toISOString();
    const destToRoute = new Map(matches.map((m) => [m.destId, m.routeId]));
    const routeToDest = new Map(matches.map((m) => [m.routeId, m.destId]));
    setDestinations((prev) =>
      prev.map((d) => {
        const matchedRouteId = destToRoute.get(d.id);
        return matchedRouteId ? { ...d, routeId: matchedRouteId, updatedAt: now } : d;
      }),
    );
    setRoutes((prev) =>
      prev.map((r) => {
        const matchedDestId = routeToDest.get(r.id);
        return matchedDestId ? { ...r, destinationId: matchedDestId, updatedAt: now } : r;
      }),
    );
    setDirty((d) => ({ ...d, destinations: true, routes: true }));
    setFeedback({
      kind: 'success',
      text: `Linked ${matches.length} destination${matches.length === 1 ? '' : 's'} to matching routes by exact name. Click Save All Local to persist.`,
    });
  }, [routeLinkAudit.exactNameMatches]);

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
      setDirty((d) => ({ ...d, destinations: true }));
      setSelectedDestId(newDest.id);
      setPlaceDestMode(false);
      setFeedback({
        kind: 'success',
        text: `Placed "${newDest.name}" at (${pt.x.toFixed(3)}, ${pt.y.toFixed(3)}). Link it to a route in the inspector below.`,
      });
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
      setDirty((d) => (d.artwork ? d : { ...d, artwork: true }));
    } else if (target.kind === 'destination') {
      setDestinations((prev) =>
        prev.map((d) => (d.id === target.id ? { ...d, position: pt, updatedAt: new Date().toISOString() } : d)),
      );
      setDirty((d) => (d.destinations ? d : { ...d, destinations: true }));
    } else if (target.kind === 'waypoint') {
      dragMovedRef.current = true;
      setRoutes((prev) =>
        prev.map((r) => {
          if (r.id !== target.routeId) return r;
          const copy = [...r.waypoints];
          copy[target.index] = pt;
          return { ...r, waypoints: copy, updatedAt: new Date().toISOString() };
        }),
      );
      setDirty((d) => (d.routes ? d : { ...d, routes: true }));
    }
  };

  const handleCanvasPointerUp = () => {
    if (
      dragTargetRef.current?.kind === 'waypoint' &&
      dragMovedRef.current &&
      dragRoutesSnapshotRef.current
    ) {
      const snapshot = dragRoutesSnapshotRef.current;
      setPastRoutes((prev) => [...prev.slice(-39), snapshot]);
      setFutureRoutes([]);
      setDirty((d) => ({ ...d, routes: true }));
    }
    dragRoutesSnapshotRef.current = null;
    dragMovedRef.current = false;
    dragTargetRef.current = null;
  };

  const handleArtworkUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const checked = await validateAndMeasureArtworkBlob(file, file.name);
    if (!checked.ok) {
      setFeedback({ kind: 'error', text: checked.error });
      return;
    }

    const candidateArtwork: ConnectivityArtwork = {
      ...artwork,
      name: file.name,
      mimeType: checked.mimeType,
      width: checked.width,
      height: checked.height,
      fileSizeBytes: checked.blob.size,
      isDemoData: false,
      updatedAt: new Date().toISOString(),
    };

    const saved = await saveArtworkWithBlob(projectId, candidateArtwork, checked.blob);
    if (!saved.ok) {
      setFeedback({ kind: 'error', text: saved.error });
      return;
    }

    const objectUrl = URL.createObjectURL(checked.blob);
    artworkBlobRef.current = checked.blob;
    replaceActiveObjectUrl(objectUrl);
    setArtwork({ ...saved.persistedArtwork, imageUrl: objectUrl });
    setDirty((d) => ({ ...d, artwork: false }));
    setFeedback({
      kind: 'success',
      text: `Saved "${file.name}" (${checked.width}×${checked.height} px, ${formatBytes(checked.blob.size)}) as Blob in IndexedDB.`,
    });
  };

  const handleUseDemoMap = async () => {
    const demoArt: ConnectivityArtwork = {
      ...defaultDocument.artwork,
      projectLabel: artwork.projectLabel,
      projectPoint: artwork.projectPoint,
      showRegionalInset: artwork.showRegionalInset,
      updatedAt: new Date().toISOString(),
    };
    const res = await clearArtworkBlobAndSaveMeta(projectId, demoArt);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    artworkBlobRef.current = null;
    replaceActiveObjectUrl(null);
    setArtwork(res.persistedArtwork);
    setDirty((d) => ({ ...d, artwork: false }));
    setFeedback({ kind: 'success', text: 'Reverted to demo schematic SVG and cleared custom IndexedDB artwork.' });
  };

  const handleAddRoute = () => {
    const newRoute: ConnectivityRoute = {
      id: `rt-${Date.now().toString(36)}`,
      projectId,
      name: `Route ${routes.length + 1}`,
      smoothing: 'balanced',
      smoothingScale: 1,
      colorToken: 'copper',
      waypoints: [artwork.projectPoint],
      isDemoData: true,
      updatedAt: new Date().toISOString(),
    };
    commitRoutes([...routes, newRoute]);
    setSelectedRouteId(newRoute.id);
    setSelectedWpIndex(0);
    setDrawMode('append');
    setFeedback({
      kind: 'success',
      text: `Created "${newRoute.name}". Click on the map to add waypoints, then assign an Associated Destination.`,
    });
  };

  const handleDeleteRoute = (routeId: string) => {
    const target = routes.find((r) => r.id === routeId);
    if (!target) return;
    const remaining = routes.filter((r) => r.id !== routeId);
    const affectedDests = destinations.filter((d) => d.routeId === routeId).length;
    commitRoutes(remaining);
    if (affectedDests > 0) {
      setDestinations((prev) =>
        prev.map((d) =>
          d.routeId === routeId ? { ...d, routeId: undefined, updatedAt: new Date().toISOString() } : d,
        ),
      );
      setDirty((d) => ({ ...d, destinations: true, routes: true }));
    }
    setSelectedRouteId(remaining[0]?.id ?? null);
    setSelectedWpIndex(null);
    setFeedback({
      kind: 'success',
      text: affectedDests
        ? `Deleted "${target.name}" and cleared ${affectedDests} destination link${affectedDests === 1 ? '' : 's'}. Click Save All Local to persist.`
        : `Deleted "${target.name}". Click Save All Local to persist.`,
    });
  };

  const handleCreateDestinationForRoute = (route: ConnectivityRoute) => {
    const endPoint = route.waypoints[route.waypoints.length - 1] ?? artwork.projectPoint;
    const now = new Date().toISOString();
    const newDest: ConnectivityDestination = {
      id: `dest-${Date.now().toString(36)}`,
      projectId,
      name: route.name,
      category: 'connectivity',
      icon: 'map-pin',
      position: endPoint,
      routeId: route.id,
      distanceVerified: false,
      description: 'Enter verified distance and travel time manually.',
      isDemoData: true,
      updatedAt: now,
    };
    setDestinations((prev) => [...prev, newDest]);
    setRoutes((prev) =>
      prev.map((r) => (r.id === route.id ? { ...r, destinationId: newDest.id, updatedAt: now } : r)),
    );
    setDirty((d) => ({ ...d, destinations: true, routes: true }));
    setSelectedDestId(newDest.id);
    setTab('destinations');
    setFeedback({
      kind: 'success',
      text: `Created destination "${newDest.name}" linked to route (${route.waypoints.length} pts). Enter distance/time and click Save All Local.`,
    });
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

  const handleInsertCurveMidpoint = () => {
    if (!selectedRoute || selectedRoute.waypoints.length !== 2) return;
    const midpoint = createOffsetMidpoint(
      selectedRoute.waypoints[0],
      selectedRoute.waypoints[1],
      0.14,
    );
    const nextWaypoints = [selectedRoute.waypoints[0], midpoint, selectedRoute.waypoints[1]];
    commitRoutes(
      routes.map((r) =>
        r.id === selectedRoute.id
          ? {
              ...r,
              waypoints: nextWaypoints,
              smoothing: r.smoothing === 'sharp' ? 'balanced' : r.smoothing,
              updatedAt: new Date().toISOString(),
            }
          : r,
      ),
    );
    setSelectedWpIndex(1);
    setDrawMode('drag');
    setReplayKey((k) => k + 1);
    setFeedback({
      kind: 'success',
      text: 'Inserted midpoint curve anchor (#2). Drag it to shape the curve.',
    });
  };

  const handleExportJson = async () => {
    try {
      const sanitizedMeta = stripInlineImageUrl(artwork);
      let exportBlob = artworkBlobRef.current;
      if (!exportBlob && artwork.artworkBlobKey) {
        exportBlob = await getArtworkBlob(artwork.artworkBlobKey);
      }

      const exportedArtwork: ConnectivityArtwork = exportBlob
        ? {
            ...sanitizedMeta,
            imageUrl: await blobToDataUrl(exportBlob),
            fileSizeBytes: exportBlob.size,
          }
        : sanitizedMeta;

      const payload: ConnectivityStudioDocument = {
        version: 1,
        artwork: exportedArtwork,
        destinations,
        routes,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${projectId}-connectivity-studio.json`;
      link.click();
      URL.revokeObjectURL(url);

      setFeedback({
        kind: 'success',
        text: exportBlob
          ? `Exported Studio JSON (${routes.length} routes, ${destinations.length} destinations) with embedded ${artwork.mimeType ?? 'image'} artwork (${artwork.width}×${artwork.height} px, ${formatBytes(exportBlob.size)}).`
          : `Exported Studio JSON (${routes.length} routes, ${destinations.length} destinations; demo schematic map).`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to export Studio JSON.',
      });
    }
  };

  const handleImportJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > ARTWORK_UPLOAD_LIMITS.maxJsonImportBytes) {
      setFeedback({
        kind: 'error',
        text: `JSON file is ${formatBytes(file.size)}. Maximum import size is ${formatBytes(ARTWORK_UPLOAD_LIMITS.maxJsonImportBytes)}.`,
      });
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setFeedback({ kind: 'error', text: 'Failed to parse JSON file.' });
      return;
    }

    const res = validateStudioImport(parsed);
    if (res.error || !res.doc) {
      setFeedback({ kind: 'error', text: res.error ?? 'Invalid JSON.' });
      return;
    }

    const importedArt = res.doc.artwork;
    const normalizedImportedArt: ConnectivityArtwork = {
      ...importedArt,
      projectId,
    };
    const normalizedDestinations = res.doc.destinations.map((d) => ({ ...d, projectId }));
    const normalizedRoutes = res.doc.routes.map((r) => ({ ...r, projectId }));

    if (importedArt.imageUrl && importedArt.imageUrl.startsWith('data:image/')) {
      let decodedBlob: Blob;
      try {
        decodedBlob = (await dataUrlToBlob(importedArt.imageUrl)).blob;
      } catch (err) {
        setFeedback({
          kind: 'error',
          text: err instanceof Error ? err.message : 'Invalid embedded artwork inside JSON.',
        });
        return;
      }

      const checked = await validateAndMeasureArtworkBlob(decodedBlob, importedArt.name);
      if (!checked.ok) {
        setFeedback({ kind: 'error', text: `Embedded artwork invalid: ${checked.error}` });
        return;
      }

      const saved = await saveStudioDocumentConsistent(
        {
          version: res.doc.version,
          artwork: {
            ...normalizedImportedArt,
            mimeType: checked.mimeType,
            width: checked.width,
            height: checked.height,
            fileSizeBytes: checked.blob.size,
            isDemoData: false,
          },
          destinations: normalizedDestinations,
          routes: normalizedRoutes,
        },
        { kind: 'set', blob: checked.blob },
      );

      if (!saved.ok) {
        setFeedback({ kind: 'error', text: saved.error });
        return;
      }

      const objectUrl = URL.createObjectURL(checked.blob);
      artworkBlobRef.current = checked.blob;
      replaceActiveObjectUrl(objectUrl);
      setArtwork({ ...saved.persistedArtwork, imageUrl: objectUrl });
      setDestinations(normalizedDestinations);
      commitRoutes(normalizedRoutes);
      setDirty({ artwork: false, destinations: false, routes: false });
      setSelectedDestId(normalizedDestinations[0]?.id ?? null);
      setSelectedRouteId(normalizedRoutes[0]?.id ?? null);
      setSelectedWpIndex(null);
      setFeedback({
        kind: 'success',
        text: `Imported ${normalizedRoutes.length} routes, ${normalizedDestinations.length} destinations, and artwork (${checked.width}×${checked.height} px, ${formatBytes(checked.blob.size)}) into IndexedDB.`,
      });
      return;
    }

    // No embedded custom image in imported JSON -> clear any stale custom blob for consistency.
    const saved = await saveStudioDocumentConsistent(
      {
        version: res.doc.version,
        artwork: {
          ...normalizedImportedArt,
          isDemoData: importedArt.isDemoData ?? true,
        },
        destinations: normalizedDestinations,
        routes: normalizedRoutes,
      },
      { kind: 'clear' },
    );

    if (!saved.ok) {
      setFeedback({ kind: 'error', text: saved.error });
      return;
    }

    artworkBlobRef.current = null;
    replaceActiveObjectUrl(null);
    setArtwork(saved.persistedArtwork);
    setDestinations(normalizedDestinations);
    commitRoutes(normalizedRoutes);
    setDirty({ artwork: false, destinations: false, routes: false });
    setSelectedDestId(normalizedDestinations[0]?.id ?? null);
    setSelectedRouteId(normalizedRoutes[0]?.id ?? null);
    setSelectedWpIndex(null);
    setFeedback({
      kind: 'success',
      text: `Imported ${normalizedRoutes.length} routes and ${normalizedDestinations.length} destinations locally (demo map).`,
    });
  };

  const handleSaveAll = async () => {
    const res = await saveStudioDocumentConsistent(
      currentDoc,
      artworkBlobRef.current
        ? { kind: 'set', blob: artworkBlobRef.current }
        : artwork.artworkBlobKey
          ? { kind: 'keep' }
          : { kind: 'clear' },
    );
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setArtwork((prev) => ({
      ...res.persistedArtwork,
      imageUrl: activeObjectUrlRef.current ?? prev.imageUrl,
    }));
    setDirty({ artwork: false, destinations: false, routes: false });
    setFeedback({
      kind: 'success',
      text: `Saved ${routes.length} routes, ${destinations.length} destinations, and artwork metadata to this browser (localStorage + IndexedDB). Note: local saves do not publish to other devices/visitors.`,
    });
  };

  const handleSaveDestinations = () => {
    if (dirty.routes) {
      const res = saveDestinationsLocal(projectId, destinations);
      if (!res.ok) {
        setFeedback({ kind: 'error', text: res.error ?? 'Save failed.' });
        return;
      }
      const rRes = saveRoutesLocal(projectId, routes);
      if (!rRes.ok) {
        setFeedback({ kind: 'error', text: rRes.error ?? 'Route links save failed.' });
        return;
      }
      setDirty((d) => ({ ...d, destinations: false, routes: false }));
      setFeedback({
        kind: 'success',
        text: `Saved ${destinations.length} destinations and ${routes.length} routes together in this browser to keep links in sync.`,
      });
      return;
    }
    const res = saveDestinationsLocal(projectId, destinations);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error ?? 'Save failed.' });
      return;
    }
    setDirty((d) => ({ ...d, destinations: false }));
    setFeedback({
      kind: 'success',
      text: `Saved ${destinations.length} destinations locally in this browser.`,
    });
  };

  const handleSaveRoutes = () => {
    const res = saveRoutesLocal(projectId, routes);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error ?? 'Save failed.' });
      return;
    }
    if (dirty.destinations) {
      const dRes = saveDestinationsLocal(projectId, destinations);
      if (!dRes.ok) {
        setFeedback({ kind: 'error', text: dRes.error ?? 'Destination links save failed.' });
        return;
      }
      setDirty((d) => ({ ...d, routes: false, destinations: false }));
      setFeedback({
        kind: 'success',
        text: `Saved ${routes.length} routes and ${destinations.length} destination links together in this browser.`,
      });
      return;
    }
    setDirty((d) => ({ ...d, routes: false }));
    setFeedback({
      kind: 'success',
      text: `Saved ${routes.length} routes locally in this browser.${dirty.artwork ? ' Note: Artwork still has unsaved edits.' : ''}`,
    });
  };

  const handleResetDemo = async () => {
    await clearStudioDocumentAll(projectId);
    artworkBlobRef.current = null;
    replaceActiveObjectUrl(null);
    setArtwork(defaultDocument.artwork);
    setDestinations(defaultDocument.destinations);
    setRoutes(defaultDocument.routes);
    setPastRoutes([]);
    setFutureRoutes([]);
    setDirty({ artwork: false, destinations: false, routes: false });
    setSelectedDestId(defaultDocument.destinations[0]?.id ?? null);
    setSelectedRouteId(defaultDocument.routes[0]?.id ?? null);
    setSelectedWpIndex(null);
    setFeedback({ kind: 'success', text: 'Reset Studio to labelled demo defaults and cleared IndexedDB artwork.' });
  };

  const inputClass =
    'mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  const activeRoutePath = selectedRoute
    ? buildRouteSvgPath(
        selectedRoute.waypoints,
        selectedRoute.smoothing,
        artwork.width,
        artwork.height,
        selectedRoute.smoothingScale ?? 1,
      )
    : '';
  const activeRouteTurnStats = selectedRoute
    ? getRouteTurnDiagnostics(selectedRoute.waypoints, artwork.width, artwork.height)
    : {
        acuteTurnCount: 0,
        hairpinCount: 0,
        clampedTurnCount: 0,
        minAngleDeg: null,
        isTwoPointStraight: false,
      };

  return (
    <div className="space-y-5">
      {/* Studio Toolbar */}
      <Surface variant="elevated" className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Studio workspace tabs">
          {(
            [
              { id: 'artwork', label: 'Artwork', icon: ImageIcon, isDirty: dirty.artwork },
              { id: 'destinations', label: 'Destinations', icon: MapPin, isDirty: dirty.destinations },
              { id: 'routes', label: 'Routes', icon: RouteIcon, isDirty: dirty.routes },
              { id: 'preview', label: 'Public Preview', icon: Eye, isDirty: false },
            ] as const
          ).map(({ id, label, icon: Icon, isDirty }) => (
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
              {isDirty ? (
                <span
                  aria-label="Unsaved changes"
                  title="Unsaved changes"
                  className={`h-1.5 w-1.5 rounded-full ${tab === id ? 'bg-[#E6CFA3]' : 'bg-[#B35D3B]'}`}
                />
              ) : null}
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
            <span>{hasUnsavedChanges ? 'Save All Local *' : 'Save All Local'}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleResetDemo}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </Surface>

      {routeLinkAudit.unlinkedLandmarks.length > 0 ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#C47958]/40 bg-[#F8EFEA] px-4 py-2.5 text-xs text-[#5C301E]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B35D3B]" aria-hidden="true" />
            <span>
              <strong>
                {routeLinkAudit.unlinkedLandmarks.length} destination
                {routeLinkAudit.unlinkedLandmarks.length === 1 ? '' : 's'} without a linked custom
                route:
              </strong>{' '}
              {routeLinkAudit.unlinkedLandmarks.map((l) => l.name).join(', ')}. Public map will not
              fabricate a direct Point A → Point B line.
            </span>
          </div>
          {routeLinkAudit.exactNameMatches.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={handleMatchByExactName}>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Link {routeLinkAudit.exactNameMatches.length} Exact Name Match
                {routeLinkAudit.exactNameMatches.length === 1 ? '' : 'es'}
              </span>
            </Button>
          ) : null}
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-sm border px-4 py-2.5 text-xs ${
            feedback.kind === 'error'
              ? 'border-status-sold/30 bg-status-sold-bg text-status-sold'
              : 'border-status-available/30 bg-status-available-bg text-status-available'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Live Public Preview */}
      {tab === 'preview' ? (
        <Surface variant="default" className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">Live Public Viewer Preview</Badge>
              {hasUnsavedChanges ? (
                <Badge tone="neutral">Unsaved local changes — click Save All Local</Badge>
              ) : (
                <Badge tone="neutral">Local browser data only</Badge>
              )}
            </div>
            <Button variant="secondary" size="sm" onClick={() => setReplayKey((k) => k + 1)}>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replay Route</span>
            </Button>
          </div>
          <StudioLivePreview
            mapConfig={mapConfig}
            landmarks={liveLandmarks}
            isDemoData={artwork.isDemoData}
            replayKey={replayKey}
          />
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
                {artworkHydrating
                  ? 'Loading artwork…'
                  : `${artwork.width}×${artwork.height} · ${artwork.isDemoData ? 'Demo Artwork' : 'IndexedDB Artwork'}`}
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
                  const path = buildRouteSvgPath(
                    route.waypoints,
                    route.smoothing,
                    artwork.width,
                    artwork.height,
                    route.smoothingScale ?? 1,
                  );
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
                      strokeLinejoin="round"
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
                      strokeLinejoin="round"
                      strokeOpacity="0.3"
                      className={reducedMotion ? undefined : 're-route-draw'}
                    />
                    <path
                      d={activeRoutePath}
                      pathLength={1}
                      fill="none"
                      stroke="#9B6E1F"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={reducedMotion ? undefined : 're-route-draw'}
                    />
                    {!reducedMotion ? (
                      <path
                        d={activeRoutePath}
                        pathLength={1}
                        fill="none"
                        stroke="#FAF8F4"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="re-route-travel"
                      />
                    ) : null}
                  </g>
                ) : null}

                {/* Waypoint handles when editing routes (curve anchors only — never shown in Public Preview) */}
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
                            dragRoutesSnapshotRef.current = routes;
                            dragMovedRef.current = false;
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
                    PNG/JPG up to {formatBytes(ARTWORK_UPLOAD_LIMITS.maxRasterBytes)} or SVG up to{' '}
                    {formatBytes(ARTWORK_UPLOAD_LIMITS.maxSvgBytes)} ({ARTWORK_UPLOAD_LIMITS.minWidth}×
                    {ARTWORK_UPLOAD_LIMITS.minHeight} to {ARTWORK_UPLOAD_LIMITS.maxWidth}×
                    {ARTWORK_UPLOAD_LIMITS.maxHeight} px). Binary artwork is stored in IndexedDB;
                    metadata stays in localStorage.
                  </p>
                </div>

                <input
                  ref={artworkFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg"
                  onChange={(e) => {
                    void handleArtworkUpload(e);
                  }}
                  className="hidden"
                />

                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" size="sm" onClick={() => artworkFileRef.current?.click()}>
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Artwork</span>
                  </Button>
                  {artwork.imageUrl || artwork.artworkBlobKey ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        void handleUseDemoMap();
                      }}
                    >
                      Use Demo Map
                    </Button>
                  ) : null}
                </div>

                <div className="rounded-sm border border-border bg-surface-muted px-3 py-2 font-mono text-[10px] leading-relaxed text-ink-secondary">
                  <div>Active: {artwork.name}</div>
                  <div>
                    Storage:{' '}
                    {artwork.artworkBlobKey
                      ? `IndexedDB Blob${artwork.fileSizeBytes ? ` (${formatBytes(artwork.fileSizeBytes)})` : ''}`
                      : 'Demo schematic SVG'}
                  </div>
                </div>

                <div>
                  <label htmlFor="art-label" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Project Origin Label
                  </label>
                  <input
                    id="art-label"
                    value={artwork.projectLabel}
                    onChange={(e) => {
                      setArtwork((p) => ({ ...p, projectLabel: e.target.value }));
                      setDirty((d) => ({ ...d, artwork: true }));
                    }}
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
                      onChange={(e) => {
                        setArtwork((p) => ({
                          ...p,
                          projectPoint: { ...p.projectPoint, x: roundNormalized(Number(e.target.value) || 0) },
                        }));
                        setDirty((d) => ({ ...d, artwork: true }));
                      }}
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
                      onChange={(e) => {
                        setArtwork((p) => ({
                          ...p,
                          projectPoint: { ...p.projectPoint, y: roundNormalized(Number(e.target.value) || 0) },
                        }));
                        setDirty((d) => ({ ...d, artwork: true }));
                      }}
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={Boolean(artwork.showRegionalInset ?? true)}
                    onChange={(e) => {
                      setArtwork((p) => ({ ...p, showRegionalInset: e.target.checked }));
                      setDirty((d) => ({ ...d, artwork: true }));
                    }}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Show optional regional overview inset when zoomed</span>
                </label>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const res = saveArtworkLocal(projectId, artwork);
                    if (res.ok) setDirty((d) => ({ ...d, artwork: false }));
                    setFeedback(
                      res.ok
                        ? { kind: 'success', text: 'Saved artwork config locally in this browser.' }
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
                        onChange={(e) => {
                          setDestinations((prev) =>
                            prev.map((d) => (d.id === selectedDestination.id ? { ...d, name: e.target.value } : d)),
                          );
                          setDirty((d) => ({ ...d, destinations: true }));
                        }}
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
                          onChange={(e) => {
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, category: e.target.value as LandmarkCategory }
                                  : d,
                              ),
                            );
                            setDirty((d) => ({ ...d, destinations: true }));
                          }}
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
                          onChange={(e) => {
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, icon: e.target.value as LandmarkIconKey }
                                  : d,
                              ),
                            );
                            setDirty((d) => ({ ...d, destinations: true }));
                          }}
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
                          onChange={(e) => {
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, distanceKm: e.target.value === '' ? undefined : Number(e.target.value) }
                                  : d,
                              ),
                            );
                            setDirty((d) => ({ ...d, destinations: true }));
                          }}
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
                          onChange={(e) => {
                            setDestinations((prev) =>
                              prev.map((d) =>
                                d.id === selectedDestination.id
                                  ? { ...d, driveTimeMinutes: e.target.value === '' ? undefined : Number(e.target.value) }
                                  : d,
                              ),
                            );
                            setDirty((d) => ({ ...d, destinations: true }));
                          }}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedDestination.distanceVerified)}
                        onChange={(e) => {
                          setDestinations((prev) =>
                            prev.map((d) =>
                              d.id === selectedDestination.id
                                ? { ...d, distanceVerified: e.target.checked }
                                : d,
                            ),
                          );
                          setDirty((d) => ({ ...d, destinations: true }));
                        }}
                        className="h-4 w-4 accent-brand"
                      />
                      <span>Verified admin-entered distance/time</span>
                    </label>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="dest-route" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                          Associated Route
                        </label>
                        {selectedDestination.routeId && routes.some((r) => r.id === selectedDestination.routeId) ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRouteId(selectedDestination.routeId!);
                              setSelectedWpIndex(null);
                              setTab('routes');
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-brand hover:underline"
                          >
                            <span>Edit Route</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                      <select
                        id="dest-route"
                        value={
                          selectedDestination.routeId ??
                          routes.find((r) => r.destinationId === selectedDestination.id)?.id ??
                          ''
                        }
                        onChange={(e) =>
                          handleLinkDestinationToRoute(
                            selectedDestination.id,
                            e.target.value || undefined,
                          )
                        }
                        className={inputClass}
                      >
                        <option value="">None (no custom route linked)</option>
                        {routes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.waypoints.length} pts · {r.smoothing})
                          </option>
                        ))}
                      </select>
                      {(() => {
                        const liveLm = liveLandmarks.find((l) => l.id === selectedDestination.id);
                        if (!liveLm || liveLm.routeStatus === 'linked') return null;
                        return (
                          <p className="rounded-sm border border-[#C47958]/40 bg-[#F8EFEA] px-2.5 py-1.5 font-mono text-[10px] leading-snug text-[#5C301E]">
                            {liveLm.routeStatus === 'missing'
                              ? `Linked route ID "${selectedDestination.routeId}" no longer exists. Select a valid route.`
                              : liveLm.routeStatus === 'insufficient'
                                ? 'Linked route has fewer than 2 waypoints. Open Routes to add points.'
                                : 'No custom route linked. Public map will not draw a fabricated direct line.'}
                          </p>
                        );
                      })()}
                    </div>

                    <div>
                      <label htmlFor="dest-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                        Description
                      </label>
                      <textarea
                        id="dest-desc"
                        rows={2}
                        value={selectedDestination.description ?? ''}
                        onChange={(e) => {
                          setDestinations((prev) =>
                            prev.map((d) =>
                              d.id === selectedDestination.id ? { ...d, description: e.target.value } : d,
                            ),
                          );
                          setDirty((d) => ({ ...d, destinations: true }));
                        }}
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
                          setRoutes((prev) =>
                            prev.map((r) =>
                              r.destinationId === selectedDestination.id
                                ? { ...r, destinationId: undefined, updatedAt: new Date().toISOString() }
                                : r,
                            ),
                          );
                          setDirty((d) => ({ ...d, destinations: true, routes: true }));
                          setSelectedDestId(null);
                          setFeedback({
                            kind: 'success',
                            text: `Deleted "${selectedDestination.name}" and cleared any inverse route link.`,
                          });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleSaveDestinations}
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
                  {routes.map((r) => {
                    const linked = routeLinkAudit.destinationsForRoute.get(r.id) ?? [];
                    const linkTag = linked.length > 0 ? `linked` : `unlinked`;
                    return (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.waypoints.length} pts · {r.smoothing} · {linkTag})
                      </option>
                    );
                  })}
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
                        onChange={(e) => {
                          setRoutes((prev) =>
                            prev.map((r) => (r.id === selectedRoute.id ? { ...r, name: e.target.value } : r)),
                          );
                          setDirty((d) => ({ ...d, routes: true }));
                        }}
                        className={inputClass}
                      />
                    </div>

                    {/* Bidirectional Route -> Destination link */}
                    <div className="space-y-1.5 rounded-sm border border-border bg-surface-muted/45 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="rt-dest"
                          className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                        >
                          Associated Destination
                        </label>
                        {(() => {
                          const linked = routeLinkAudit.destinationsForRoute.get(selectedRoute.id) ?? [];
                          return linked.length > 0 ? (
                            <span className="rounded-xs bg-status-available-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-status-available">
                              Linked ({linked.length})
                            </span>
                          ) : (
                            <span className="rounded-xs bg-[#F6E7E5] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[#84342C]">
                              Unlinked
                            </span>
                          );
                        })()}
                      </div>

                      <select
                        id="rt-dest"
                        value={
                          selectedRoute.destinationId ??
                          routeLinkAudit.destinationsForRoute.get(selectedRoute.id)?.[0]?.id ??
                          ''
                        }
                        onChange={(e) =>
                          handleLinkRouteToDestination(selectedRoute.id, e.target.value || undefined)
                        }
                        className={inputClass}
                      >
                        <option value="">None (hidden on public map until linked)</option>
                        {destinations.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({LANDMARK_CATEGORY_META[d.category].label})
                          </option>
                        ))}
                      </select>

                      {(routeLinkAudit.destinationsForRoute.get(selectedRoute.id) ?? []).length === 0 ? (
                        <div className="pt-1">
                          <p className="mb-2 font-mono text-[10px] leading-snug text-[#5C301E]">
                            Assign a destination so this {selectedRoute.waypoints.length}-point
                            route appears on Public Preview and the public map.
                          </p>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="w-full"
                            onClick={() => handleCreateDestinationForRoute(selectedRoute)}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Create Destination at Route End</span>
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    {/* Route curve mode */}
                    <div className="space-y-2.5">
                      <div>
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                          Route Curve Mode
                        </span>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                          {SMOOTHING_OPTIONS.map((opt) => (
                            <RouteModePreviewThumbnail
                              key={opt.value}
                              waypoints={selectedRoute.waypoints}
                              mode={opt.value}
                              smoothingScale={selectedRoute.smoothingScale ?? 1}
                              active={selectedRoute.smoothing === opt.value}
                              label={opt.label}
                              onSelect={() => {
                                commitRoutes(
                                  routes.map((r) =>
                                    r.id === selectedRoute.id
                                      ? { ...r, smoothing: opt.value, updatedAt: new Date().toISOString() }
                                      : r,
                                  ),
                                );
                                setReplayKey((k) => k + 1);
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      {selectedRoute.smoothing !== 'sharp' ? (
                        <div>
                          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                            <label htmlFor="rt-curve-scale">Curve Strength</label>
                            <span>{Math.round((selectedRoute.smoothingScale ?? 1) * 100)}%</span>
                          </div>
                          <input
                            id="rt-curve-scale"
                            type="range"
                            min={0.2}
                            max={1}
                            step={0.05}
                            value={selectedRoute.smoothingScale ?? 1}
                            onChange={(e) => {
                              const nextScale = Number(e.target.value);
                              setRoutes((prev) =>
                                prev.map((r) =>
                                  r.id === selectedRoute.id
                                    ? { ...r, smoothingScale: nextScale, updatedAt: new Date().toISOString() }
                                    : r,
                                ),
                              );
                              setDirty((d) => ({ ...d, routes: true }));
                            }}
                            className="mt-1 block w-full cursor-pointer accent-brand"
                          />
                        </div>
                      ) : null}

                      {activeRouteTurnStats.isTwoPointStraight ? (
                        <div className="space-y-2 rounded-sm border border-border-strong bg-surface-muted/70 px-2.5 py-2">
                          <p className="font-mono text-[10px] leading-relaxed text-ink-secondary">
                            Two-point routes stay straight. Insert a midpoint anchor to bend the
                            curve along your road.
                          </p>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={handleInsertCurveMidpoint}
                            className="w-full"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Insert Midpoint Curve Anchor</span>
                          </Button>
                        </div>
                      ) : null}

                      {activeRouteTurnStats.acuteTurnCount > 0 ? (
                        <p className="rounded-sm border border-accent/30 bg-accent-soft px-2.5 py-1.5 font-mono text-[10px] leading-relaxed text-accent">
                          {activeRouteTurnStats.acuteTurnCount} acute turn
                          {activeRouteTurnStats.acuteTurnCount === 1 ? '' : 's'}
                          {activeRouteTurnStats.hairpinCount > 0
                            ? ` (${activeRouteTurnStats.hairpinCount} hairpin${activeRouteTurnStats.hairpinCount === 1 ? '' : 's'})`
                            : ''}{' '}
                          (min {activeRouteTurnStats.minAngleDeg}°) — spline tangents clamped to
                          prevent loops and overshoot.
                        </p>
                      ) : null}

                      <p className="font-mono text-[10px] leading-relaxed text-ink-muted">
                        Centripetal Catmull-Rom spline passing through every anchor. Illustrative
                        schematic styling only — never exact road geometry or real-world distance.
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

                    {/* Ordered waypoint coordinate inspector */}
                    <div className="border-t border-border pt-2.5">
                      <button
                        type="button"
                        onClick={() => setShowWaypointsList((v) => !v)}
                        className="flex w-full cursor-pointer items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-secondary hover:text-ink"
                      >
                        <span>Ordered Waypoints ({selectedRoute.waypoints.length})</span>
                        <span>{showWaypointsList ? 'Hide' : 'Inspect'}</span>
                      </button>
                      {showWaypointsList ? (
                        <ol className="mt-2 max-h-40 divide-y divide-border overflow-y-auto rounded-sm border border-border bg-surface px-2.5 py-1 font-mono text-[10px]">
                          {selectedRoute.waypoints.map((wp, idx) => (
                            <li key={`wplist-${idx}`}>
                              <button
                                type="button"
                                onClick={() => setSelectedWpIndex(idx)}
                                className={`flex w-full cursor-pointer items-center justify-between py-1 text-left ${
                                  idx === selectedWpIndex
                                    ? 'font-semibold text-accent'
                                    : 'text-ink-secondary hover:text-ink'
                                }`}
                              >
                                <span>
                                  #{idx + 1}
                                  {idx === 0
                                    ? ' (Start)'
                                    : idx === selectedRoute.waypoints.length - 1
                                      ? ' (End)'
                                      : ''}
                                </span>
                                <span className="tabular-nums">
                                  ({wp.x.toFixed(4)}, {wp.y.toFixed(4)})
                                </span>
                              </button>
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRoute(selectedRoute.id)}
                        className="text-status-sold hover:bg-status-sold-bg"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete Route</span>
                      </Button>
                      <Button variant="primary" size="sm" onClick={handleSaveRoutes}>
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
