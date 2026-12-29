import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, MapPin, Maximize2, Minimize2, Minus, Navigation, Plus, RotateCcw, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  LANDMARK_CATEGORY_META,
  resolveLandmarkPosition,
  resolveRoutePath,
  SCHEMATIC_VIEWBOX,
} from '@/data/connectivity';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { ConnectivityMapConfig, LocationLandmark } from '@/types';

export interface ConnectivitySvgMapProps {
  readonly mapConfig: ConnectivityMapConfig;
  readonly landmarks: readonly LocationLandmark[];
  readonly selectedLandmarkId: string | null;
  readonly onSelectLandmark: (landmark: LocationLandmark | null) => void;
  readonly isFullscreen?: boolean;
  readonly onToggleFullscreen?: () => void;
  readonly isDemoData?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.8;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function ConnectivitySvgMap({
  mapConfig,
  landmarks,
  selectedLandmarkId,
  onSelectLandmark,
  isFullscreen = false,
  onToggleFullscreen,
  isDemoData = true,
}: ConnectivitySvgMapProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const dragOriginRef = useRef<{ cx: number; cy: number; px: number; py: number } | null>(null);

  const width = mapConfig.viewBoxWidth || SCHEMATIC_VIEWBOX.width;
  const height = mapConfig.viewBoxHeight || SCHEMATIC_VIEWBOX.height;
  const originPx = {
    x: mapConfig.projectPoint.x * width,
    y: mapConfig.projectPoint.y * height,
  };

  const clampPan = useCallback((nx: number, ny: number, scale: number) => {
    const vp = viewportRef.current;
    if (!vp || scale <= 1) return { x: 0, y: 0 };
    const maxX = ((scale - 1) * vp.clientWidth) / 2;
    const maxY = ((scale - 1) * vp.clientHeight) / 2;
    return { x: clamp(nx, -maxX, maxX), y: clamp(ny, -maxY, maxY) };
  }, []);

  // Native non-passive wheel listener so zooming inside the map never triggers passive warnings.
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

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || zoom <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    dragOriginRef.current = {
      cx: event.clientX,
      cy: event.clientY,
      px: pan.x,
      py: pan.y,
    };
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

  const selectedIndex = landmarks.findIndex((l) => l.id === selectedLandmarkId);
  const selectedLandmark = selectedIndex >= 0 ? landmarks[selectedIndex] : null;
  const selectedRoutePath = selectedLandmark
    ? (() => {
        const norm = resolveLandmarkPosition(
          selectedLandmark,
          selectedIndex,
          landmarks.length,
          mapConfig.projectPoint,
        );
        return resolveRoutePath(selectedLandmark, originPx, { x: norm.x * width, y: norm.y * height });
      })()
    : null;

  const pinScale = clamp(1 / Math.sqrt(zoom), 0.65, 1);

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-sm border border-border-strong bg-[#F4EFE5] ${
        isFullscreen ? 'h-full w-full' : 'w-full'
      }`}
    >
      {/* Map top toolbar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-sm border border-border-strong/80 bg-canvas/92 px-3 py-1.5 shadow-xs backdrop-blur-xs">
          <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink">
            Schematic Map · {isDemoData ? 'Demo Illustration' : 'Overview'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Map zoom controls"
            className="inline-flex items-center rounded-sm border border-border-strong/80 bg-canvas/94 p-0.5 shadow-xs backdrop-blur-xs"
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
            <span className="min-w-[2.9rem] text-center font-mono text-[11px] font-medium text-ink">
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
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong/80 bg-canvas/94 text-ink shadow-xs backdrop-blur-xs transition-colors hover:bg-brand hover:text-ink-inverse"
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

      {/* Interactive SVG schematic viewport */}
      <div
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="Interactive schematic connectivity map. Use plus and minus to zoom, zero to reset, or click markers to animate routes."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`relative w-full overflow-hidden select-none focus-visible:outline-offset-[-2px] ${
          isFullscreen ? 'flex-1 min-h-[360px]' : 'aspect-[16/10] sm:aspect-[16/10]'
        } ${zoom > 1 ? (isPanning ? 'cursor-grabbing touch-none' : 'cursor-grab touch-none') : 'cursor-default'}`}
      >
        <div
          className={`h-full w-full origin-center ${
            isPanning || reducedMotion ? '' : 'transition-transform duration-200 ease-out'
          }`}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid slice"
            className="block h-full w-full"
          >
            <defs>
              <pattern id="re-carto-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path
                  d="M 60 0 L 0 0 0 60"
                  fill="none"
                  stroke="#DED7C8"
                  strokeWidth="0.7"
                  strokeOpacity="0.6"
                />
              </pattern>
              <filter id="re-gold-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Parchment base & delicate architectural grid */}
            <rect width={width} height={height} fill="#F4EFE5" />
            <rect width={width} height={height} fill="url(#re-carto-grid)" />

            {/* Soft illustrative landscape reserves / green belts */}
            <path
              d="M -20 420 Q 110 350, 210 410 T 390 540 L 390 620 L -20 620 Z"
              fill="#E2ECE4"
              fillOpacity="0.82"
            />
            <path
              d="M 610 -20 Q 740 80, 860 55 T 990 150 L 990 -20 Z"
              fill="#E0EAE2"
              fillOpacity="0.78"
            />
            <ellipse cx="485" cy="185" rx="95" ry="44" fill="#E6EFE8" fillOpacity="0.7" />
            <ellipse cx="800" cy="465" rx="115" ry="52" fill="#E4EDE6" fillOpacity="0.65" />

            {/* Calm illustrative water ribbon */}
            <path
              d="M 40 590 C 120 510, 170 465, 215 405 C 265 340, 290 250, 260 150 C 242 90, 220 40, 185 -10"
              fill="none"
              stroke="#CEDCD9"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 40 590 C 120 510, 170 465, 215 405 C 265 340, 290 250, 260 150 C 242 90, 220 40, 185 -10"
              fill="none"
              stroke="#DDE7E4"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Illustrative outer ring road arc */}
            <path
              d="M 95 215 C 195 95, 580 55, 835 165 C 910 255, 895 450, 765 535"
              fill="none"
              stroke="#CFC6B4"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M 95 215 C 195 95, 580 55, 835 165 C 910 255, 895 450, 765 535"
              fill="none"
              stroke="#FAF8F4"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 95 215 C 195 95, 580 55, 835 165 C 910 255, 895 450, 765 535"
              fill="none"
              stroke="#B8AE9A"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />

            {/* Secondary arterial roads */}
            <path
              d="M 210 155 C 325 220, 410 278, 442 312 C 495 368, 575 415, 685 480"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M 355 45 C 385 160, 415 245, 442 312 C 465 368, 495 442, 520 565"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M 442 312 C 510 296, 585 262, 695 200 C 750 168, 795 142, 855 112"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 308 450 C 350 422, 398 378, 442 312"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="5.5"
              strokeLinecap="round"
            />

            {/* Primary east–west expressway casing */}
            <path
              d="M -20 262 C 145 268, 285 292, 442 312 C 590 330, 745 316, 980 342"
              fill="none"
              stroke="#C9BFA9"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d="M -20 262 C 145 268, 285 292, 442 312 C 590 330, 745 316, 980 342"
              fill="none"
              stroke="#FAF8F4"
              strokeWidth="11"
              strokeLinecap="round"
            />
            <path
              d="M -20 262 C 145 268, 285 292, 442 312 C 590 330, 745 316, 980 342"
              fill="none"
              stroke="#A89A82"
              strokeWidth="1.2"
              strokeDasharray="10 8"
            />

            {/* Subtle schematic rail corridor */}
            <path
              d="M 600 590 C 645 450, 680 310, 708 188 C 722 125, 738 65, 755 -10"
              fill="none"
              stroke="#8B968F"
              strokeWidth="2.5"
              strokeOpacity="0.65"
            />
            <path
              d="M 600 590 C 645 450, 680 310, 708 188 C 722 125, 738 65, 755 -10"
              fill="none"
              stroke="#8B968F"
              strokeWidth="6"
              strokeDasharray="1.5 11"
              strokeOpacity="0.55"
            />

            {/* Refined schematic corridor labels */}
            <text
              x="716"
              y="303"
              fill="#535B54"
              fontSize="10"
              fontWeight="500"
              letterSpacing="0.14em"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {mapConfig.primaryCorridorLabel.toUpperCase()}
            </text>
            <text
              x="530"
              y="96"
              fill="#535B54"
              fontSize="9.5"
              letterSpacing="0.12em"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {mapConfig.ringRoadLabel.toUpperCase()}
            </text>
            <text
              x="110"
              y="252"
              fill="#535B54"
              fontSize="9.5"
              letterSpacing="0.12em"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {mapConfig.secondaryCorridorLabel.toUpperCase()}
            </text>

            {/* Animated gold selected route path */}
            {selectedLandmark && selectedRoutePath ? (
              <g key={selectedLandmark.id} aria-hidden="true">
                {/* Soft amber-gold ambient glow underlay */}
                <path
                  d={selectedRoutePath}
                  pathLength={1}
                  fill="none"
                  stroke="#C99A44"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeOpacity="0.34"
                  className={reducedMotion ? undefined : 're-route-draw'}
                />
                {/* Primary burnished gold route stroke */}
                <path
                  d={selectedRoutePath}
                  pathLength={1}
                  fill="none"
                  stroke="#9B6E1F"
                  strokeWidth="5"
                  strokeLinecap="round"
                  className={reducedMotion ? undefined : 're-route-draw'}
                />
                {/* Delicate ivory highlight thread */}
                <path
                  d={selectedRoutePath}
                  fill="none"
                  stroke="#FAF8F4"
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                  strokeDasharray="6 8"
                  strokeLinecap="round"
                />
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
              const r = isSelected ? 17 : 13;

              return (
                <g
                  key={landmark.id}
                  transform={`translate(${px}, ${py}) scale(${pinScale})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${landmark.name} (${meta.label}${landmark.driveTimeMinutes ? `, ~${landmark.driveTimeMinutes} min demo` : ''})`}
                  aria-pressed={isSelected}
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
                  {isSelected ? (
                    <circle
                      r={r + 11}
                      fill="#C69848"
                      fillOpacity={0.26}
                      stroke="#9F7024"
                      strokeWidth={2}
                    />
                  ) : null}

                  <circle r={r + 2} cy={2.5} fill="#15251F" fillOpacity={0.18} />
                  <circle
                    r={r}
                    fill={isSelected ? '#9F7024' : meta.color}
                    stroke="#FAF8F4"
                    strokeWidth={isSelected ? 3 : 2.2}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FAF8F4"
                    fontSize={isSelected ? 11.5 : 9.5}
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
                stroke="#9F7024"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <circle r="19" fill="#1A3128" stroke="#FAF8F4" strokeWidth="3.2" />
              <circle r="6" fill="#D5B26E" />
              <g transform="translate(0, -35)">
                <rect
                  x="-76"
                  y="-14"
                  width="152"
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

            {/* Delicate architectural compass rose */}
            <g transform={`translate(${width - 52}, ${height - 56})`} opacity="0.82" aria-hidden="true">
              <circle r="20" fill="#FAF8F4" fillOpacity="0.88" stroke="#B2A896" strokeWidth="1" />
              <polygon points="0,-14 4,0 0,-3 -4,0" fill="#7B5822" />
              <polygon points="0,14 4,0 0,3 -4,0" fill="#1A3128" fillOpacity="0.45" />
              <text
                y="-23"
                textAnchor="middle"
                fill="#535B54"
                fontSize="8.5"
                fontWeight="600"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                N
              </text>
            </g>
          </svg>
        </div>

        {/* Floating selected destination info card (sm+ & fullscreen) / docked below map on mobile */}
        <AnimatePresence>
          {selectedLandmark ? (
            <motion.div
              key={selectedLandmark.id}
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
              transition={{ duration: 0.25, ease: MOTION_EASE.editorial }}
              role="status"
              aria-live="polite"
              className={
                isFullscreen
                  ? 'absolute bottom-3 left-3 right-3 z-20 rounded-sm border border-border-strong bg-canvas/96 p-4 shadow-md backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-auto sm:w-[310px]'
                  : 'hidden sm:block sm:absolute sm:bottom-4 sm:left-4 sm:z-20 sm:w-[310px] sm:rounded-sm sm:border sm:border-border-strong sm:bg-canvas/96 sm:p-4 sm:shadow-md sm:backdrop-blur-md'
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center rounded-xs px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-inverse"
                    style={{ backgroundColor: LANDMARK_CATEGORY_META[selectedLandmark.category].color }}
                  >
                    {LANDMARK_CATEGORY_META[selectedLandmark.category].label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectLandmark(null)}
                  aria-label="Close destination card"
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-border text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <h3 className="mt-2.5 font-display text-2xl font-medium leading-tight text-ink">
                {selectedLandmark.name}
              </h3>

              {selectedLandmark.description ? (
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {selectedLandmark.description}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3 font-mono text-xs text-ink">
                {typeof selectedLandmark.distanceKm === 'number' ? (
                  <span className="inline-flex items-center gap-1">
                    <Navigation className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {selectedLandmark.distanceKm.toFixed(1)} km
                  </span>
                ) : null}
                {typeof selectedLandmark.driveTimeMinutes === 'number' ? (
                  <span className="inline-flex items-center gap-1 rounded-xs bg-accent-soft px-2 py-0.5 text-accent">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    ~{selectedLandmark.driveTimeMinutes} min
                  </span>
                ) : null}
                {isDemoData ? (
                  <Badge tone="neutral" className="ml-auto text-[9px]">
                    Demo
                  </Badge>
                ) : null}
              </div>
            </motion.div>
          ) : (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-1.5 rounded-sm border border-border-strong/80 bg-canvas/92 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-secondary shadow-xs backdrop-blur-xs sm:bottom-4 sm:left-4 sm:inline-flex">
              <MapPin className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>Select a marker or destination</span>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile docked destination card (non-fullscreen) */}
      {!isFullscreen ? (
        <div className="border-t border-border-strong bg-canvas p-4 sm:hidden">
          {selectedLandmark ? (
            <div role="status" aria-live="polite">
              <div className="flex items-start justify-between gap-2">
                <span
                  className="inline-flex items-center rounded-xs px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-inverse"
                  style={{ backgroundColor: LANDMARK_CATEGORY_META[selectedLandmark.category].color }}
                >
                  {LANDMARK_CATEGORY_META[selectedLandmark.category].label}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectLandmark(null)}
                  aria-label="Close destination card"
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-border text-ink-secondary"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <h3 className="mt-2 font-display text-2xl font-medium leading-tight text-ink">
                {selectedLandmark.name}
              </h3>
              {selectedLandmark.description ? (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {selectedLandmark.description}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-2.5 font-mono text-xs text-ink">
                {typeof selectedLandmark.distanceKm === 'number' ? (
                  <span className="inline-flex items-center gap-1">
                    <Navigation className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {selectedLandmark.distanceKm.toFixed(1)} km
                  </span>
                ) : null}
                {typeof selectedLandmark.driveTimeMinutes === 'number' ? (
                  <span className="inline-flex items-center gap-1 rounded-xs bg-accent-soft px-2 py-0.5 text-accent">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    ~{selectedLandmark.driveTimeMinutes} min
                  </span>
                ) : null}
                {isDemoData ? (
                  <Badge tone="neutral" className="ml-auto text-[9px]">
                    Demo
                  </Badge>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-secondary">
              <MapPin className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>Select a marker or destination below</span>
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
