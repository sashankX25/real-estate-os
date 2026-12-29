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

export interface ConnectivitySvgMapProps {
  readonly mapConfig: ConnectivityMapConfig;
  readonly landmarks: readonly LocationLandmark[];
  readonly selectedLandmarkId: string | null;
  readonly hoveredLandmarkId?: string | null;
  readonly onSelectLandmark: (landmark: LocationLandmark | null) => void;
  readonly onHoverLandmark?: (landmarkId: string | null) => void;
  readonly isFullscreen?: boolean;
  readonly onToggleFullscreen?: () => void;
  readonly isDemoData?: boolean;
  readonly replayKey?: number;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function ConnectivitySvgMap({
  mapConfig,
  landmarks,
  selectedLandmarkId,
  hoveredLandmarkId = null,
  onSelectLandmark,
  onHoverLandmark,
  isFullscreen = false,
  onToggleFullscreen,
  isDemoData = true,
  replayKey = 0,
}: ConnectivitySvgMapProps) {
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

  // Hover preview overrides the locked selection temporarily; exiting restores locked selection.
  const activeLandmarkId = hoveredLandmarkId ?? selectedLandmarkId;
  const isPreviewingHover = Boolean(hoveredLandmarkId && hoveredLandmarkId !== selectedLandmarkId);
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

  // Native non-passive wheel zoom listener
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
    const pts = activeLandmark.routeWaypoints && activeLandmark.routeWaypoints.length >= 2
      ? activeLandmark.routeWaypoints
      : [
          mapConfig.projectPoint,
          resolveLandmarkPosition(activeLandmark, activeIndex, landmarks.length, mapConfig.projectPoint),
        ];
    const bounds = computeNormalizedBounds(pts);
    if (!bounds) return;
    const fit = computeFitViewportTransform(bounds, vp.clientWidth, vp.clientHeight, 0.28, MIN_ZOOM, 2.4);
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

  // Compute inset viewport box rectangle (normalized 0..1) when zoomed in.
  const vpW = viewportRef.current?.clientWidth || width;
  const vpH = viewportRef.current?.clientHeight || height;
  const insetBoxW = 1 / zoom;
  const insetBoxH = 1 / zoom;
  const insetBoxX = clamp(0.5 - insetBoxW / 2 - pan.x / (vpW * zoom), 0, 1 - insetBoxW);
  const insetBoxY = clamp(0.5 - insetBoxH / 2 - pan.y / (vpH * zoom), 0, 1 - insetBoxH);

  const renderInfoCardContent = (landmark: LocationLandmark, compact = false) => {
    const meta = LANDMARK_CATEGORY_META[landmark.category];
    const Icon = landmark.icon ? LANDMARK_ICON_MAP[landmark.icon] : LANDMARK_ICON_MAP[meta.defaultIcon];
    return (
      <>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-inverse"
              style={{ backgroundColor: meta.color }}
            >
              <Icon className="h-3 w-3" aria-hidden="true" />
              {meta.label}
            </span>
            {isPreviewingHover ? (
              <span className="rounded-xs bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-accent">
                Preview
              </span>
            ) : null}
          </div>
          {!isPreviewingHover ? (
            <button
              type="button"
              onClick={() => onSelectLandmark(null)}
              aria-label="Close destination card"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-border text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <h3 className={`mt-2 font-display font-medium leading-tight text-ink ${compact ? 'text-2xl' : 'text-2xl'}`}>
          {landmark.name}
        </h3>

        {landmark.description ? (
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            {landmark.description}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-border pt-2.5 font-mono text-xs text-ink">
          {typeof landmark.distanceKm === 'number' ? (
            <span className="inline-flex items-center gap-1">
              <Navigation className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {landmark.distanceKm.toFixed(1)} km
            </span>
          ) : null}
          {typeof landmark.driveTimeMinutes === 'number' ? (
            <span className="inline-flex items-center gap-1 rounded-xs bg-accent-soft px-2 py-0.5 text-accent">
              <Clock className="h-3 w-3" aria-hidden="true" />
              ~{landmark.driveTimeMinutes} min
            </span>
          ) : null}
          {landmark.distanceVerified ? (
            <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] font-medium text-status-available">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Verified
            </span>
          ) : isDemoData ? (
            <Badge tone="neutral" className="ml-auto text-[9px]">
              Demo
            </Badge>
          ) : null}
        </div>
      </>
    );
  };

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-sm border border-border-strong bg-[#F5F1E8] ${
        isFullscreen ? 'h-full w-full' : 'w-full'
      }`}
    >
      {/* Top map toolbar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-2.5 sm:p-4">
        <div className="pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-border-strong/80 bg-canvas/94 px-2.5 py-1.5 shadow-xs backdrop-blur-xs sm:px-3">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: mapConfig.artworkUrl ? '#1F553E' : '#2E4C61' }}
            aria-hidden="true"
          />
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink sm:hidden">
            {mapConfig.artworkUrl ? 'Custom Map' : 'Demo Map'}
          </span>
          <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink sm:inline">
            {mapConfig.artworkUrl
              ? 'Custom Map Artwork'
              : 'Demo Schematic Map · Illustrative'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Map zoom controls"
            className="inline-flex items-center rounded-sm border border-border-strong/80 bg-canvas/95 p-0.5 shadow-xs backdrop-blur-xs"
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
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="hidden min-w-[2.9rem] text-center font-mono text-[11px] font-medium text-ink sm:inline">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => clamp(Math.round((z + 0.35) * 100) / 100, MIN_ZOOM, MAX_ZOOM))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in map"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {activeLandmark ? (
              <button
                type="button"
                onClick={handleFitActive}
                aria-label="Fit selected route in view"
                title="Fit selected route"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs border-l border-border text-ink-secondary transition-colors hover:bg-surface-muted hover:text-brand"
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
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs border-l border-border text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {onToggleFullscreen ? (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong/80 bg-canvas/95 text-ink shadow-xs backdrop-blur-xs transition-colors hover:bg-brand hover:text-ink-inverse"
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
        aria-label="Interactive connectivity map. Hover or click markers to animate routes; press plus/minus to zoom and zero to reset."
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
              <pattern id="re-carto-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path
                  d="M 60 0 L 0 0 0 60"
                  fill="none"
                  stroke="#DBD4C6"
                  strokeWidth="0.7"
                  strokeOpacity="0.65"
                />
              </pattern>
            </defs>

            <ConnectivityArtworkLayer mapConfig={mapConfig} width={width} height={height} />

            {/* Animated route: stroke-dashoffset draw + travelling highlight */}
            {activeLandmark && activeRoutePath ? (
              <g key={`${activeLandmark.id}-${replayKey}`} aria-hidden="true">
                {/* Soft copper-gold ambient halo */}
                <path
                  d={activeRoutePath}
                  pathLength={1}
                  fill="none"
                  stroke="#C99A44"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeOpacity={isPreviewingHover ? 0.24 : 0.34}
                  className={reducedMotion ? undefined : 're-route-draw'}
                />
                {/* Primary copper-gold route line */}
                <path
                  d={activeRoutePath}
                  pathLength={1}
                  fill="none"
                  stroke={isPreviewingHover ? '#4E6B80' : '#9B6E1F'}
                  strokeWidth={isPreviewingHover ? '4' : '4.8'}
                  strokeLinecap="round"
                  className={reducedMotion ? undefined : 're-route-draw'}
                />
                {/* Travelling luminous highlight */}
                {!reducedMotion ? (
                  <path
                    d={activeRoutePath}
                    pathLength={1}
                    fill="none"
                    stroke="#FAF8F4"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeOpacity="0.92"
                    className="re-route-travel"
                  />
                ) : null}
              </g>
            ) : null}

            {/* Destination markers */}
            {landmarks.map((landmark, index) => {
              const meta = LANDMARK_CATEGORY_META[landmark.category];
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
                      strokeWidth={2.5}
                      className="re-dest-pulse"
                    />
                  ) : null}

                  {isActive ? (
                    <circle
                      r={r + 10}
                      fill={isPreviewingHover ? '#2E4C61' : '#C99A44'}
                      fillOpacity={0.22}
                      stroke={isPreviewingHover ? '#2E4C61' : '#9B6E1F'}
                      strokeWidth={1.8}
                    />
                  ) : null}

                  <circle r={r + 2} cy={2.5} fill="#15251F" fillOpacity={0.18} />
                  <circle
                    r={r}
                    fill={isActive ? (isPreviewingHover ? '#2E4C61' : '#9B6E1F') : meta.color}
                    stroke="#FAF8F4"
                    strokeWidth={isActive ? 3 : 2.2}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FAF8F4"
                    fontSize={isActive ? 11.5 : 9.5}
                    fontWeight="600"
                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                    style={{ pointerEvents: 'none' }}
                  >
                    {meta.shortCode}
                  </text>
                </g>
              );
            })}

            {/* Project Origin Anchor Marker */}
            <g transform={`translate(${originPx.x}, ${originPx.y}) scale(${pinScale})`}>
              <circle
                r="28"
                fill="#1A3128"
                fillOpacity="0.14"
                stroke="#9B6E1F"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <circle r="19" fill="#1A3128" stroke="#FAF8F4" strokeWidth="3.2" />
              <circle r="6" fill="#D5B26E" />
              <g transform="translate(0, -35)">
                <rect
                  x="-78"
                  y="-14"
                  width="156"
                  height="24"
                  rx="3"
                  fill="#15251F"
                  stroke="#D5B26E"
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  y="1.5"
                  fill="#FAF8F4"
                  fontSize="9.5"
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
            <g transform={`translate(${width - 46}, ${height - 50})`} opacity="0.86" aria-hidden="true">
              <circle r="19" fill="#FAF8F4" fillOpacity="0.9" stroke="#B2A896" strokeWidth="1" />
              <polygon points="0,-13 3.5,0 0,-2.5 -3.5,0" fill="#8C5C1C" />
              <polygon points="0,13 3.5,0 0,2.5 -3.5,0" fill="#2E4C61" fillOpacity="0.55" />
              <text
                y="-22"
                textAnchor="middle"
                fill="#3C505D"
                fontSize="8.5"
                fontWeight="600"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                N
              </text>
            </g>
          </svg>
        </div>

        {/* Optional regional overview inset (bottom-right, shown cleanly on sm+ when zoomed or toggled) */}
        {showInset && zoom > 1.05 ? (
          <div className="pointer-events-auto absolute bottom-3 right-3 z-20 hidden w-[124px] overflow-hidden rounded-sm border border-border-strong bg-canvas/94 p-1 shadow-sm backdrop-blur-xs sm:block sm:bottom-4 sm:right-4">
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

        {/* Floating destination info card (sm+ & fullscreen) */}
        <AnimatePresence mode="wait">
          {activeLandmark ? (
            <motion.div
              key={activeLandmark.id}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 6 }}
              transition={{ duration: 0.22, ease: MOTION_EASE.editorial }}
              role="status"
              aria-live="polite"
              className={
                isFullscreen
                  ? 'absolute bottom-3 left-3 right-3 z-20 rounded-sm border border-border-strong bg-canvas/96 p-4 shadow-md backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-auto sm:w-[318px]'
                  : 'hidden sm:absolute sm:bottom-4 sm:left-4 sm:z-20 sm:block sm:w-[318px] sm:rounded-sm sm:border sm:border-border-strong sm:bg-canvas/96 sm:p-4 sm:shadow-md sm:backdrop-blur-md'
              }
            >
              {renderInfoCardContent(activeLandmark)}
            </motion.div>
          ) : (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-1.5 rounded-sm border border-border-strong/80 bg-canvas/92 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-secondary shadow-xs backdrop-blur-xs sm:bottom-4 sm:left-4 sm:inline-flex">
              <MapPin className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>Hover to preview · Click to lock</span>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile docked destination card (non-fullscreen) */}
      {!isFullscreen ? (
        <div className="border-t border-border-strong bg-canvas p-4 sm:hidden">
          {activeLandmark ? (
            <div role="status" aria-live="polite">
              {renderInfoCardContent(activeLandmark, true)}
            </div>
          ) : (
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-secondary">
              <MapPin className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>Tap a marker or destination below</span>
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
