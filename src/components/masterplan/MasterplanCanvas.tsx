import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { MARKER_CATEGORY_META } from '@/data/masterplan';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { MasterplanMarker } from '@/types';

export interface MasterplanCanvasProps {
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly markers: readonly MasterplanMarker[];
  readonly selectedId: string | null;
  readonly zoom: number;
  readonly pan: { readonly x: number; readonly y: number };
  readonly minZoom?: number;
  readonly maxZoom?: number;
  readonly onZoomChange: (nextZoom: number) => void;
  readonly onPanChange: (nextPan: { x: number; y: number }) => void;
  readonly onSelectMarker: (id: string | null) => void;
  readonly editable?: boolean;
  readonly addMode?: boolean;
  readonly onAddAt?: (coords: { x: number; y: number }) => void;
  readonly onMoveMarker?: (id: string, coords: { x: number; y: number }) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundNorm(value: number): number {
  return Math.round(clamp(value, 0.02, 0.98) * 1000) / 1000;
}

export function MasterplanCanvas({
  imageUrl,
  imageAlt,
  imageWidth,
  imageHeight,
  markers,
  selectedId,
  zoom,
  pan,
  minZoom = 1,
  maxZoom = 3.5,
  onZoomChange,
  onPanChange,
  onSelectMarker,
  editable = false,
  addMode = false,
  onAddAt,
  onMoveMarker,
}: MasterplanCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [isPanning, setIsPanning] = useState(false);
  const [draggingMarkerId, setDraggingMarkerId] = useState<string | null>(null);
  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  const clientToNormalized = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: roundNorm((clientX - rect.left) / rect.width),
      y: roundNorm((clientY - rect.top) / rect.height),
    };
  }, []);

  const clampPan = useCallback(
    (nextX: number, nextY: number, scale: number) => {
      const vp = viewportRef.current;
      if (!vp || scale <= 1) return { x: 0, y: 0 };
      const maxX = ((scale - 1) * vp.clientWidth) / 2;
      const maxY = ((scale - 1) * vp.clientHeight) / 2;
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    [],
  );

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      const nextZoom = clamp(Math.round((zoom + delta) * 100) / 100, minZoom, maxZoom);
      onZoomChange(nextZoom);
      onPanChange(clampPan(pan.x, pan.y, nextZoom));
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [zoom, pan.x, pan.y, minZoom, maxZoom, onZoomChange, onPanChange, clampPan]);

  const handleViewportPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;

    if (editable && addMode && onAddAt) {
      const coords = clientToNormalized(event.clientX, event.clientY);
      if (coords) onAddAt(coords);
      return;
    }

    if (zoom <= 1) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    dragOriginRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handleViewportPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingMarkerId && editable && onMoveMarker) {
      const coords = clientToNormalized(event.clientX, event.clientY);
      if (coords) onMoveMarker(draggingMarkerId, coords);
      return;
    }

    if (!isPanning || !dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.clientX;
    const dy = event.clientY - dragOriginRef.current.clientY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragOriginRef.current.moved = true;
    }
    onPanChange(clampPan(dragOriginRef.current.panX + dx, dragOriginRef.current.panY + dy, zoom));
  };

  const handleViewportPointerUp = () => {
    setIsPanning(false);
    setDraggingMarkerId(null);
    dragOriginRef.current = null;
  };

  const handleMarkerPointerDown = (
    event: ReactPointerEvent<SVGGElement>,
    marker: MasterplanMarker,
  ) => {
    event.stopPropagation();
    onSelectMarker(marker.id);

    if (editable && onMoveMarker) {
      viewportRef.current?.setPointerCapture(event.pointerId);
      setDraggingMarkerId(marker.id);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      const next = clamp(zoom + 0.35, minZoom, maxZoom);
      onZoomChange(next);
      onPanChange(clampPan(pan.x, pan.y, next));
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      const next = clamp(zoom - 0.35, minZoom, maxZoom);
      onZoomChange(next);
      onPanChange(clampPan(pan.x, pan.y, next));
    } else if (event.key === '0') {
      event.preventDefault();
      onZoomChange(1);
      onPanChange({ x: 0, y: 0 });
    } else if (zoom > 1 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const step = 48;
      const dx = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0;
      const dy = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0;
      onPanChange(clampPan(pan.x + dx, pan.y + dy, zoom));
    }
  };

  // Keep SVG pin visual size balanced regardless of zoom level.
  const pinScale = clamp(1 / Math.sqrt(zoom), 0.58, 1);

  return (
    <div
      ref={viewportRef}
      tabIndex={0}
      role="region"
      aria-label="Interactive masterplan canvas. Use plus and minus to zoom, zero to reset, or Tab to navigate markers."
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={handleViewportPointerUp}
      onKeyDown={handleKeyDown}
      className={`relative w-full overflow-hidden rounded-sm border border-border bg-surface-muted select-none focus-visible:outline-offset-2 ${
        editable && addMode
          ? 'cursor-crosshair'
          : zoom > 1
            ? isPanning
              ? 'cursor-grabbing touch-none'
              : 'cursor-grab touch-none'
            : 'cursor-default'
      }`}
      style={{ aspectRatio: `${imageWidth} / ${imageHeight}` }}
    >
      <div
        ref={stageRef}
        className={`relative h-full w-full origin-center ${
          isPanning || draggingMarkerId || reducedMotion
            ? ''
            : 'transition-transform duration-200 ease-out'
        }`}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
      >
        <img
          src={imageUrl}
          alt={imageAlt}
          width={imageWidth}
          height={imageHeight}
          draggable={false}
          decoding="async"
          className="pointer-events-none block h-full w-full object-fill"
        />

        <svg
          viewBox={`0 0 ${imageWidth} ${imageHeight}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          role="group"
          aria-label="Masterplan SVG markers"
        >
          {markers.map((marker) => {
            const meta = MARKER_CATEGORY_META[marker.category];
            const isSelected = marker.id === selectedId;
            const cx = marker.x * imageWidth;
            const cy = marker.y * imageHeight;
            const radius = isSelected ? 22 : 17;

            return (
              <g
                key={marker.id}
                transform={`translate(${cx}, ${cy}) scale(${pinScale})`}
                role="button"
                tabIndex={0}
                aria-label={`${marker.code}: ${marker.title} (${meta.label}, ${marker.status})`}
                aria-pressed={isSelected}
                onPointerDown={(event) => handleMarkerPointerDown(event, marker)}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectMarker(marker.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.stopPropagation();
                    onSelectMarker(marker.id);
                  }
                }}
                className={`${
                  editable ? 'cursor-move' : 'cursor-pointer'
                } focus:outline-none`}
              >
                {/* Soft halo ring for selected marker */}
                {isSelected ? (
                  <circle
                    r={radius + 11}
                    fill={meta.color}
                    fillOpacity={0.22}
                    stroke={meta.color}
                    strokeWidth={2}
                    strokeOpacity={0.7}
                  />
                ) : null}

                {/* Subtle drop shadow disc */}
                <circle r={radius + 2} cy={3} fill="#15251F" fillOpacity={0.22} />

                {/* Main circular marker body */}
                <circle
                  r={radius}
                  fill={meta.color}
                  stroke={meta.ringColor}
                  strokeWidth={isSelected ? 3.5 : 2.5}
                />

                {/* Monospace identifier */}
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FAF8F4"
                  fontSize={isSelected ? 12.5 : 11}
                  fontWeight={600}
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  style={{ pointerEvents: 'none' }}
                >
                  {marker.code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {editable && addMode ? (
        <div className="pointer-events-none absolute left-3 top-3 rounded-sm bg-brand px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-inverse shadow-sm">
          Click anywhere on plan to place marker
        </div>
      ) : null}
    </div>
  );
}
