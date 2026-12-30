import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Focus,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  LANDMARK_CATEGORY_META,
  resolveLandmarkPosition,
  resolveRoutePath,
  SCHEMATIC_VIEWBOX,
} from '@/data/connectivity';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  buildRouteSvgPath,
  computeFitViewportTransform,
  computeNormalizedBounds,
} from '@/lib/connectivity';
import { MOTION_EASE } from '@/lib/motion';
import type { ConnectivityMapConfig, LocationLandmark } from '@/types';
import { ConnectivityArtworkLayer } from './ConnectivityArtworkLayer';
import { LANDMARK_ICON_MAP } from './landmarkIcons';
import type { ConnectivitySelectionMode } from './useConnectivityTour';

export interface ConnectivitySvgMapProps {
  readonly mapConfig: ConnectivityMapConfig;
  readonly landmarks: readonly LocationLandmark[];
  readonly selectedLandmarkId: string | null;
  readonly hoveredLandmarkId?: string | null;
  readonly selectionMode?: ConnectivitySelectionMode;
  readonly onSelectLandmark: (landmark: LocationLandmark | null) => void;
  readonly onHoverLandmark?: (landmarkId: string | null) => void;
  readonly onUnlockAndResume?: () => void;
  readonly isFullscreen?: boolean;
  readonly onToggleFullscreen?: () => void;
  readonly isDemoData?: boolean;
  readonly replayKey?: number;
  readonly variant?: 'default' | 'editorial';
  readonly hideDock?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function getShortDestinationLabel(name: string): string {
  const cleaned = name.replace(/\s*\(Demo\)\s*/i, '').trim();
  if (cleaned.length <= 26) return cleaned;
  const words = cleaned.split(/\s+/);
  let out = '';
  for (const word of words) {
    const candidate = out ? `${out} ${word}` : word;
    if (candidate.length > 26) break;
    out = candidate;
  }
  return (out || cleaned.slice(0, 25)).replace(/[&,\-–—]+$/, '').trim();
}

/**
 * Deterministic label offset relative to map center so adjacent landmark names stay legible
 * and never collide with the central project pin, expressway strip, or top map toolbar.
 */
function getLabelOffset(normX: number, normY: number): { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' } {
  if (normY < 0.23) {
    return { dx: 0, dy: 28, anchor: 'middle' };
  }
  if (normY > 0.7) {
    return { dx: 0, dy: 27, anchor: 'middle' };
  }
  // Keep labels sitting along the east-west expressway vertically clear of the road casing.
  if (normX < 0.22 && normY > 0.4 && normY < 0.52) {
    return { dx: 0, dy: 27, anchor: 'middle' };
  }
  if (normX > 0.76 && normY > 0.48 && normY < 0.6) {
    return { dx: 0, dy: -21, anchor: 'middle' };
  }
  if (normX > 0.76) {
    return { dx: -20, dy: 4, anchor: 'end' };
  }
  if (normX < 0.22) {
    return { dx: 20, dy: 4, anchor: 'start' };
  }
  if (normX >= 0.56) {
    return { dx: 0, dy: 27, anchor: 'middle' };
  }
  return { dx: -20, dy: 4, anchor: 'end' };
}

export function ConnectivitySvgMap({
  mapConfig,
  landmarks,
  selectedLandmarkId,
  hoveredLandmarkId = null,
  selectionMode,
  onSelectLandmark,
  onHoverLandmark,
  onUnlockAndResume,
  isFullscreen = false,
  onToggleFullscreen,
  isDemoData = true,
  replayKey = 0,
  variant = 'default',
  hideDock = false,
}: ConnectivitySvgMapProps) {
  const isEditorial = variant === 'editorial';
  const viewportRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [showInset, setShowInset] = useState(Boolean(mapConfig.showRegionalInset ?? true));
  const dragOriginRef = useRef<{ cx: number; cy: number; px: number; py: number } | null>(null);

  const width = mapConfig.viewBoxWidth || SCHEMATIC_VIEWBOX.width;
  const height = mapConfig.viewBoxHeight || SCHEMATIC_VIEWBOX.height;
  const originPx = {
    x: mapConfig.projectPoint.x * width,
    y: mapConfig.projectPoint.y * height,
  };

  // Hover preview overrides selection temporarily; exiting restores locked/tour destination.
  const activeLandmarkId = hoveredLandmarkId ?? selectedLandmarkId;
  const isPreviewingHover = Boolean(hoveredLandmarkId && hoveredLandmarkId !== selectedLandmarkId);
  const effectiveMode: ConnectivitySelectionMode =
    selectionMode ?? (isPreviewingHover ? 'preview' : selectedLandmarkId ? 'locked' : 'idle');

  const activeIndex = landmarks.findIndex((l) => l.id === activeLandmarkId);
  const activeLandmark = activeIndex >= 0 ? landmarks[activeIndex] : null;

  const activeRoutePath = activeLandmark
    ? (() => {
        if (activeLandmark.routeWaypoints && activeLandmark.routeWaypoints.length >= 2) {
          return buildRouteSvgPath(
            activeLandmark.routeWaypoints,
            activeLandmark.routeSmoothing ?? 'balanced',
            width,
            height,
            activeLandmark.routeSmoothingScale ?? 1,
          );
        }
        // Studio-managed landmarks with missing/unlinked/<2 waypoint routes must NEVER
        // silently draw a fabricated direct Point A -> Point B connector.
        if (activeLandmark.routeStatus !== undefined) {
          return null;
        }
        const norm = resolveLandmarkPosition(
          activeLandmark,
          activeIndex,
          landmarks.length,
          mapConfig.projectPoint,
        );
        return resolveRoutePath(activeLandmark, originPx, { x: norm.x * width, y: norm.y * height });
      })()
    : null;

  const clampPan = useCallback((nx: number, ny: number, scale: number) => {
    const vp = viewportRef.current;
    if (!vp || scale <= 1) return { x: 0, y: 0 };
    const maxX = ((scale - 1) * vp.clientWidth) / 2;
    const maxY = ((scale - 1) * vp.clientHeight) / 2;
    return { x: clamp(nx, -maxX, maxX), y: clamp(ny, -maxY, maxY) };
  }, []);

  // Native non-passive wheel zoom listener.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      const next = clamp(Math.round((zoom + delta) * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      setZoom(next);
      setPan((prev) => clampPan(prev.x, prev.y, next));
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [zoom, clampPan]);

  const handleFitActive = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    if (!activeLandmark) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const pts =
      activeLandmark.routeWaypoints && activeLandmark.routeWaypoints.length >= 2
        ? activeLandmark.routeWaypoints
        : [
            mapConfig.projectPoint,
            resolveLandmarkPosition(activeLandmark, activeIndex, landmarks.length, mapConfig.projectPoint),
          ];
    const bounds = computeNormalizedBounds(pts);
    if (!bounds) return;
    const fit = computeFitViewportTransform(bounds, vp.clientWidth, vp.clientHeight, 0.3, MIN_ZOOM, 2.3);
    setZoom(fit.zoom);
    setPan(fit.pan);
  }, [activeLandmark, activeIndex, landmarks.length, mapConfig.projectPoint]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || zoom <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    dragOriginRef.current = { cx: event.clientX, cy: event.clientY, px: pan.x, py: pan.y };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPanning || !dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.cx;
    const dy = event.clientY - dragOriginRef.current.cy;
    setPan(clampPan(dragOriginRef.current.px + dx, dragOriginRef.current.py + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    dragOriginRef.current = null;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setZoom((z) => clamp(Math.round((z + 0.3) * 100) / 100, MIN_ZOOM, MAX_ZOOM));
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      setZoom((z) => {
        const next = clamp(Math.round((z - 0.3) * 100) / 100, MIN_ZOOM, MAX_ZOOM);
        setPan((prev) => clampPan(prev.x, prev.y, next));
        return next;
      });
    } else if (event.key === '0') {
      event.preventDefault();
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else if (zoom > 1 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const step = 42;
      const dx = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0;
      const dy = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0;
      setPan((prev) => clampPan(prev.x + dx, prev.y + dy, zoom));
    }
  };

  const pinScale = clamp(1 / Math.sqrt(zoom), 0.62, 1);

  const vpW = viewportRef.current?.clientWidth || width;
  const vpH = viewportRef.current?.clientHeight || height;
  const insetBoxW = 1 / zoom;
  const insetBoxH = 1 / zoom;
  const insetBoxX = clamp(0.5 - insetBoxW / 2 - pan.x / (vpW * zoom), 0, 1 - insetBoxW);
  const insetBoxY = clamp(0.5 - insetBoxH / 2 - pan.y / (vpH * zoom), 0, 1 - insetBoxH);

  const renderDockContent = (landmark: LocationLandmark, fullscreenCompact = false) => {
    const meta = LANDMARK_CATEGORY_META[landmark.category];
    const Icon = landmark.icon ? LANDMARK_ICON_MAP[landmark.icon] : LANDMARK_ICON_MAP[meta.defaultIcon];

    return (
      <div
        className={
          fullscreenCompact
            ? 'flex flex-col gap-2'
            : 'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5'
        }
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-ink-inverse shadow-xs"
            style={{ backgroundColor: isPreviewingHover ? '#2E4C61' : meta.color }}
          >
            <Icon className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                style={{ color: meta.color }}
              >
                {meta.label}
              </span>
              {effectiveMode === 'preview' ? (
                <span className="rounded-xs bg-[#E6EEF3] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-[#2E4C61]">
                  Preview
                </span>
              ) : effectiveMode === 'locked' ? (
                <span className="inline-flex items-center gap-0.5 rounded-xs bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-accent">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  Locked
                </span>
              ) : null}
              {landmark.distanceVerified ? (
                <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-medium text-status-available">
                  <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                  Verified
                </span>
              ) : isDemoData ? (
                <Badge tone="neutral" className="py-0 text-[9px]">
                  Demo
                </Badge>
              ) : null}
              {landmark.routeStatus === 'unlinked' ? (
                <span className="rounded-xs bg-[#F6E7E5] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[#84342C]">
                  No route linked
                </span>
              ) : landmark.routeStatus === 'missing' ? (
                <span className="rounded-xs bg-[#F6E7E5] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[#84342C]">
                  Route missing
                </span>
              ) : landmark.routeStatus === 'insufficient' ? (
                <span className="rounded-xs bg-[#F6E7E5] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[#84342C]">
                  &lt; 2 waypoints
                </span>
              ) : null}
            </div>
            <h3 className="mt-0.5 font-display text-[22px] font-medium leading-tight text-ink">
              {landmark.name}
            </h3>
            {landmark.description ? (
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                {landmark.description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-border pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-ink">
            {typeof landmark.distanceKm === 'number' ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Navigation className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {landmark.distanceKm.toFixed(1)} km
              </span>
            ) : null}
            {typeof landmark.driveTimeMinutes === 'number' ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xs bg-brand px-2.5 py-1 text-[11px] font-semibold text-ink-inverse">
                <Clock className="h-3 w-3" aria-hidden="true" />
                ~{landmark.driveTimeMinutes} min
              </span>
            ) : null}
          </div>

          {effectiveMode === 'locked' && onUnlockAndResume ? (
            <button
              type="button"
              onClick={onUnlockAndResume}
              aria-label="Unlock destination and resume tour"
              title="Resume guided tour"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : effectiveMode === 'locked' ? (
            <button
              type="button"
              onClick={() => onSelectLandmark(null)}
              aria-label="Close destination card"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative flex flex-col overflow-hidden ${
        isEditorial
          ? 'rounded-sm border border-[#E5DEC9]/75 bg-[#F5F1E8]'
          : 'rounded-sm border border-border-strong bg-[#F4EFE4] shadow-sm'
      } ${isFullscreen ? 'h-full w-full' : 'w-full'}`}
    >
      {/* Top map toolbar (docked above SVG on mobile to keep top markers unobstructed; floating on sm+) */}
      <div
        className={`relative z-20 flex items-center justify-between gap-2 px-2.5 py-2 sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0 sm:border-b-0 sm:bg-transparent sm:p-3.5 ${
          isEditorial
            ? 'border-b border-[#E5DEC9]/75 bg-[#FAF8F4]'
            : 'border-b border-border bg-[#F7F3EA]'
        }`}
      >
        <div
          className={`pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1.5 backdrop-blur-xs sm:px-3 ${
            isEditorial
              ? 'border border-[#DDD4C2]/80 bg-[#FAF8F4]/90'
              : 'border border-border-strong/85 bg-canvas/94 shadow-xs'
          }`}
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: mapConfig.artworkUrl ? '#1A3128' : '#7B5822' }}
            aria-hidden="true"
          />
          <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#1A3128] sm:hidden">
            {mapConfig.artworkUrl ? 'Custom Map' : 'Demo Map'}
          </span>
          <span className="hidden font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#1A3128]/90 sm:inline">
            {mapConfig.artworkUrl
              ? 'Custom Map · Normalized Overlay'
              : 'Illustrative Regional Map · Demo'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Map zoom controls"
            className={`inline-flex items-center rounded-sm p-0.5 backdrop-blur-xs ${
              isEditorial
                ? 'border border-[#DDD4C2]/85 bg-[#FAF8F4]/92'
                : 'border border-border-strong/85 bg-canvas/95 shadow-xs'
            }`}
          >
            <button
              type="button"
              onClick={() =>
                setZoom((z) => {
                  const next = clamp(Math.round((z - 0.35) * 100) / 100, MIN_ZOOM, MAX_ZOOM);
                  setPan((prev) => clampPan(prev.x, prev.y, next));
                  return next;
                })
              }
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out map"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs text-ink transition-colors hover:bg-[#F2EFE8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="hidden min-w-[2.9rem] text-center font-mono text-[10.5px] font-medium text-ink tabular-nums sm:inline">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => clamp(Math.round((z + 0.35) * 100) / 100, MIN_ZOOM, MAX_ZOOM))
              }
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in map"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs text-ink transition-colors hover:bg-[#F2EFE8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {activeLandmark ? (
              <button
                type="button"
                onClick={handleFitActive}
                aria-label="Fit selected route in view"
                title="Fit selected route"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs border-l border-[#E4DDD0] text-ink-secondary transition-colors hover:bg-[#F2EFE8] hover:text-[#1A3128]"
              >
                <Focus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
              aria-label="Reset map view"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs border-l border-[#E4DDD0] text-ink-secondary transition-colors hover:bg-[#F2EFE8] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {onToggleFullscreen ? (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map'}
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm text-ink backdrop-blur-xs transition-colors hover:bg-[#1A3128] hover:text-[#FAF8F4] ${
                isEditorial
                  ? 'border border-[#DDD4C2]/85 bg-[#FAF8F4]/92'
                  : 'border border-border-strong/85 bg-canvas/95 shadow-xs'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* Interactive SVG viewport */}
      <div
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="Interactive connectivity map. Hover or focus markers to preview routes, click to lock, plus/minus to zoom, zero to reset."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`relative w-full overflow-hidden select-none focus-visible:outline-offset-[-2px] ${
          isFullscreen ? 'min-h-[360px] flex-1' : ''
        } ${zoom > 1 ? (isPanning ? 'cursor-grabbing touch-none' : 'cursor-grab touch-none') : 'cursor-default'}`}
        style={isFullscreen ? undefined : { aspectRatio: `${width} / ${height}` }}
      >
        <div
          className={`h-full w-full origin-center ${
            isPanning || reducedMotion ? '' : 'transition-transform duration-300 ease-out'
          }`}
          style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }}
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid meet"
            className="block h-full w-full"
          >
            <defs>
              <pattern id="re-carto-grid" width="64" height="64" patternUnits="userSpaceOnUse">
                <path
                  d="M 64 0 L 0 0 0 64"
                  fill="none"
                  stroke="#DCD3C2"
                  strokeWidth="0.65"
                  strokeOpacity="0.55"
                />
              </pattern>
            </defs>

            <ConnectivityArtworkLayer mapConfig={mapConfig} width={width} height={height} />

            {/* Subtle inactive corridor preview lines so spatial connectivity reads immediately */}
            {!mapConfig.artworkUrl
              ? landmarks.map((lm, idx) => {
                  if (lm.id === activeLandmarkId) return null;
                  const path =
                    lm.routeWaypoints && lm.routeWaypoints.length >= 2
                      ? buildRouteSvgPath(
                          lm.routeWaypoints,
                          lm.routeSmoothing ?? 'balanced',
                          width,
                          height,
                          lm.routeSmoothingScale ?? 1,
                        )
                      : lm.routeStatus !== undefined
                        ? null
                        : resolveRoutePath(
                            lm,
                            originPx,
                            (() => {
                              const norm = resolveLandmarkPosition(
                                lm,
                                idx,
                                landmarks.length,
                                mapConfig.projectPoint,
                              );
                              return { x: norm.x * width, y: norm.y * height };
                            })(),
                          );
                  if (!path) return null;
                  return (
                    <path
                      key={`dim-${lm.id}`}
                      d={path}
                      fill="none"
                      stroke="#7C8E9B"
                      strokeWidth="1.6"
                      strokeOpacity="0.22"
                      strokeDasharray="4 6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })
              : null}

            {/* Animated active route: halo + progressive stroke draw + travelling highlight */}
            {activeLandmark && activeRoutePath ? (
              <g key={`${activeLandmark.id}-${replayKey}`} aria-hidden="true">
                <path
                  d={activeRoutePath}
                  pathLength={1}
                  fill="none"
                  stroke={isPreviewingHover ? '#4E6B80' : '#C99A44'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity={isPreviewingHover ? 0.24 : 0.34}
                  className={reducedMotion ? undefined : 're-route-draw'}
                />
                <path
                  d={activeRoutePath}
                  pathLength={1}
                  fill="none"
                  stroke={isPreviewingHover ? '#2E4C61' : '#9B6E1F'}
                  strokeWidth={isPreviewingHover ? '4.2' : '4.8'}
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
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.92"
                    className="re-route-travel"
                  />
                ) : null}
              </g>
            ) : null}

            {/* Meaningful Icon Landmark Markers with non-overlapping destination labels */}
            {landmarks.map((landmark, index) => {
              const meta = LANDMARK_CATEGORY_META[landmark.category];
              const Icon = landmark.icon
                ? LANDMARK_ICON_MAP[landmark.icon]
                : LANDMARK_ICON_MAP[meta.defaultIcon];
              const norm = resolveLandmarkPosition(
                landmark,
                index,
                landmarks.length,
                mapConfig.projectPoint,
              );
              const px = norm.x * width;
              const py = norm.y * height;
              const isSelected = landmark.id === selectedLandmarkId;
              const isActive = landmark.id === activeLandmarkId;
              const r = isActive ? 17 : 13;
              const iconSize = isActive ? 16 : 12.5;
              const labelOffset = getLabelOffset(norm.x, norm.y);
              const shortLabel = getShortDestinationLabel(landmark.name);

              return (
                <g
                  key={landmark.id}
                  transform={`translate(${px}, ${py}) scale(${pinScale})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${landmark.name} (${meta.label}${landmark.driveTimeMinutes ? `, ~${landmark.driveTimeMinutes} min` : ''})`}
                  aria-pressed={isSelected}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') {
                      onHoverLandmark?.(landmark.id);
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === 'mouse') {
                      onHoverLandmark?.(null);
                    }
                  }}
                  onFocus={() => onHoverLandmark?.(landmark.id)}
                  onBlur={() => onHoverLandmark?.(null)}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectLandmark(landmark);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.stopPropagation();
                      onSelectLandmark(landmark);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Destination pulse ring on active marker */}
                  {isActive && !reducedMotion ? (
                    <circle
                      r={r + 4}
                      fill="none"
                      stroke={isPreviewingHover ? '#2E4C61' : '#9B6E1F'}
                      strokeWidth={2.4}
                      className="re-dest-pulse"
                    />
                  ) : null}

                  {isActive ? (
                    <circle
                      r={r + 9}
                      fill={isPreviewingHover ? '#2E4C61' : '#C99A44'}
                      fillOpacity={0.22}
                      stroke={isPreviewingHover ? '#2E4C61' : '#9B6E1F'}
                      strokeWidth={1.6}
                    />
                  ) : null}

                  {/* Ground shadow */}
                  <circle r={r + 1.5} cy={2.2} fill="#15251F" fillOpacity={0.2} />
                  {/* Pin body */}
                  <circle
                    r={r}
                    fill={isActive ? (isPreviewingHover ? '#2E4C61' : '#9B6E1F') : meta.color}
                    stroke="#FAF8F4"
                    strokeWidth={isActive ? 2.8 : 2.1}
                  />
                  {/* Crisp Lucide vector icon inside SVG marker */}
                  <g
                    transform={`translate(${-iconSize / 2}, ${-iconSize / 2})`}
                    style={{ pointerEvents: 'none' }}
                  >
                    <Icon
                      width={iconSize}
                      height={iconSize}
                      stroke="#FAF8F4"
                      strokeWidth={2.2}
                    />
                  </g>

                  {/* Readable destination micro-label (highlighted pill when active) */}
                  <g style={{ pointerEvents: 'none' }}>
                    {isActive ? (
                      <text
                        x={labelOffset.dx}
                        y={labelOffset.dy}
                        textAnchor={labelOffset.anchor}
                        fill="#15251F"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                        paintOrder="stroke"
                        stroke="#FAF8F4"
                        strokeWidth="5"
                        strokeLinejoin="round"
                      >
                        {shortLabel}
                      </text>
                    ) : (
                      <text
                        x={labelOffset.dx}
                        y={labelOffset.dy}
                        textAnchor={labelOffset.anchor}
                        fill="#26332D"
                        fontSize="8.8"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                        paintOrder="stroke"
                        stroke="#F4EFE4"
                        strokeWidth="4"
                        strokeLinejoin="round"
                        opacity="0.88"
                      >
                        {shortLabel}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}

            {/* Prominent Project Origin Anchor Marker */}
            <g transform={`translate(${originPx.x}, ${originPx.y}) scale(${pinScale})`}>
              {!reducedMotion ? (
                <circle
                  r="24"
                  fill="none"
                  stroke="#1A3128"
                  strokeOpacity="0.35"
                  strokeWidth="1.6"
                  className="re-dest-pulse"
                />
              ) : null}
              <circle
                r="26"
                fill="#1A3128"
                fillOpacity="0.12"
                stroke="#9B6E1F"
                strokeWidth="1.4"
                strokeDasharray="3.5 3.5"
              />
              <circle r="18" fill="#1A3128" stroke="#FAF8F4" strokeWidth="3" />
              <polygon points="0,-7.5 6,0 0,7.5 -6,0" fill="#D5B26E" />
              <circle r="2" fill="#1A3128" />
              <g transform="translate(0, -34)">
                <rect
                  x="-82"
                  y="-13"
                  width="164"
                  height="23"
                  rx="2.5"
                  fill="#15251F"
                  stroke="#D5B26E"
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  y="1.8"
                  fill="#FAF8F4"
                  fontSize="9.2"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                >
                  {mapConfig.projectLabel.length > 26
                    ? `${mapConfig.projectLabel.slice(0, 24)}…`
                    : mapConfig.projectLabel}
                </text>
              </g>
            </g>

            {/* Architectural compass rose */}
            <g transform={`translate(${width - 42}, ${height - 44})`} opacity="0.9" aria-hidden="true">
              <circle r="17" fill="#FAF8F4" fillOpacity="0.92" stroke="#B5AC9B" strokeWidth="1" />
              <polygon points="0,-11.5 3,0 0,-2.2 -3,0" fill="#8C5C1C" />
              <polygon points="0,11.5 3,0 0,2.2 -3,0" fill="#2E4C61" fillOpacity="0.58" />
              <text
                y="-20"
                textAnchor="middle"
                fill="#2E4C61"
                fontSize="8"
                fontWeight="700"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                N
              </text>
            </g>
          </svg>
        </div>

        {/* Optional regional overview inset (shown bottom-right when zoomed) */}
        {showInset && zoom > 1.05 ? (
          <div className="pointer-events-auto absolute bottom-3 right-3 z-20 hidden w-[124px] overflow-hidden rounded-sm border border-border-strong bg-canvas/94 p-1 shadow-sm backdrop-blur-xs sm:block">
            <div className="mb-0.5 flex items-center justify-between px-1">
              <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-ink-muted">
                Overview
              </span>
              <button
                type="button"
                onClick={() => setShowInset(false)}
                aria-label="Hide overview inset"
                className="cursor-pointer text-ink-muted hover:text-ink"
              >
                <X className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            </div>
            <svg viewBox="0 0 100 62" className="block w-full rounded-xs bg-[#EDE8DD]">
              <circle
                cx={mapConfig.projectPoint.x * 100}
                cy={mapConfig.projectPoint.y * 62}
                r="3.2"
                fill="#1A3128"
              />
              <rect
                x={insetBoxX * 100}
                y={insetBoxY * 62}
                width={insetBoxW * 100}
                height={insetBoxH * 62}
                fill="#9B6E1F"
                fillOpacity="0.18"
                stroke="#9B6E1F"
                strokeWidth="1.4"
              />
            </svg>
          </div>
        ) : null}

        {/* Compact floating destination card inside Fullscreen mode */}
        {isFullscreen ? (
          <AnimatePresence mode="wait">
            {activeLandmark ? (
              <motion.div
                key={activeLandmark.id}
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 4 }}
                transition={{ duration: 0.2, ease: MOTION_EASE.editorial }}
                role="status"
                aria-live="polite"
                className="absolute bottom-3 left-3 right-3 z-20 rounded-sm border border-border-strong bg-canvas/96 p-4 shadow-md backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-auto sm:w-[360px]"
              >
                {renderDockContent(activeLandmark, true)}
              </motion.div>
            ) : null}
          </AnimatePresence>
        ) : null}
      </div>

      {/* Unified bottom destination information dock (never obscures map markers on desktop or mobile) */}
      {!isFullscreen && !hideDock ? (
        <div
          className={
            isEditorial
              ? 'border-t border-[#E5DEC9] bg-[#FAF8F4] px-4 py-3.5 sm:px-5 sm:py-4'
              : 'border-t border-border-strong bg-[#FCFBF7] px-4 py-3.5 sm:px-5 sm:py-4'
          }
        >
          <AnimatePresence mode="wait">
            {activeLandmark ? (
              <motion.div
                key={activeLandmark.id}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -3 }}
                transition={{ duration: 0.18, ease: MOTION_EASE.editorial }}
                role="status"
                aria-live="polite"
              >
                {renderDockContent(activeLandmark)}
              </motion.div>
            ) : (
              <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Hover a marker or row to preview · Click to lock</span>
              </p>
            )}
          </AnimatePresence>
        </div>
      ) : null}
    </div>
  );
}
