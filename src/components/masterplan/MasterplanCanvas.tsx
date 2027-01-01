import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ImagePlus, RefreshCw, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getMarkerCategoryStyle } from '@/data/masterplan';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { MasterplanMarker } from '@/types';

export interface MasterplanCanvasProps {
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly markers: readonly MasterplanMarker[];
  readonly selectedId: string | null;
  readonly hoveredId?: string | null;
  readonly popoverMarker?: MasterplanMarker | null;
  readonly zoom: number;
  readonly pan: { readonly x: number; readonly y: number };
  readonly minZoom?: number;
  readonly maxZoom?: number;
  readonly onZoomChange: (nextZoom: number) => void;
  readonly onPanChange: (nextPan: { x: number; y: number }) => void;
  readonly onSelectMarker: (id: string | null) => void;
  readonly onHoverMarker?: (id: string | null) => void;
  readonly onClosePopover?: () => void;
  readonly editable?: boolean;
  readonly addMode?: boolean;
  readonly onAddAt?: (coords: { x: number; y: number }) => void;
  readonly onMoveMarker?: (id: string, coords: { x: number; y: number }) => void;
  readonly onRequestUpload?: () => void;
  readonly onRequestPickMedia?: () => void;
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
  hoveredId = null,
  popoverMarker = null,
  zoom,
  pan,
  minZoom = 1,
  maxZoom = 3.5,
  onZoomChange,
  onPanChange,
  onSelectMarker,
  onHoverMarker,
  onClosePopover,
  editable = false,
  addMode = false,
  onAddAt,
  onMoveMarker,
  onRequestUpload,
  onRequestPickMedia,
}: MasterplanCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [isPanning, setIsPanning] = useState(false);
  const [draggingMarkerId, setDraggingMarkerId] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [popoverImgError, setPopoverImgError] = useState(false);
  const [imageRetryKey, setImageRetryKey] = useState(0);
  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  useEffect(() => {
    setPopoverImgError(false);
  }, [popoverMarker?.id, popoverMarker?.imageUrl]);

  const hasImageUrl = Boolean(imageUrl && imageUrl.trim());
  const showEmptyState = !hasImageUrl;
  const showErrorState = hasImageUrl && imageError;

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
    if (event.button !== 0 || showEmptyState || showErrorState) return;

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

  // Keep SVG pin visual size balanced regardless of artwork resolution and zoom level.
  const safeWidth = imageWidth > 0 ? imageWidth : 1200;
  const safeHeight = imageHeight > 0 ? imageHeight : 800;
  const resolutionScale = clamp(safeWidth / 1200, 0.85, 2.8);
  const pinScale = clamp(resolutionScale / Math.sqrt(zoom), 0.58, 3.2);

  if (showEmptyState || showErrorState) {
    return (
      <div
        role="region"
        aria-label={showEmptyState ? 'Masterplan artwork empty state' : 'Masterplan artwork failed to load'}
        className="flex min-h-[340px] w-full flex-col items-center justify-center rounded-sm border border-dashed border-border-strong bg-surface-muted/70 px-6 py-14 text-center"
        style={{ aspectRatio: `${safeWidth} / ${safeHeight}` }}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-strong bg-canvas text-accent">
          <ImagePlus className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-2xl font-medium text-ink">
          {showEmptyState ? 'Upload Masterplan Artwork' : 'Unable to Load Masterplan Artwork'}
        </h3>
        <p className="mt-2 max-w-md text-sm text-ink-secondary">
          {showEmptyState
            ? "Add the project's site layout or masterplan image to start placing markers."
            : 'The configured masterplan image could not be displayed. Retry loading it or upload a replacement PNG, JPG, or WebP image.'}
        </p>

        {markers.length > 0 && editable ? (
          <p className="mt-2 font-mono text-[11px] text-ink-muted">
            {markers.length} saved marker{markers.length === 1 ? '' : 's'} preserved and will appear once artwork is attached.
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {showErrorState ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setImageError(false);
                setImageRetryKey((k) => k + 1);
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          ) : null}
          {editable && onRequestUpload ? (
            <Button variant="primary" size="sm" onClick={onRequestUpload}>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showErrorState ? 'Replace Artwork' : 'Upload Artwork'}</span>
            </Button>
          ) : null}
          {editable && onRequestPickMedia ? (
            <Button variant="secondary" size="sm" onClick={onRequestPickMedia}>
              <span>Choose Existing Media</span>
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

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
      style={{ aspectRatio: `${safeWidth} / ${safeHeight}` }}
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
          key={imageRetryKey}
          src={imageUrl}
          alt={imageAlt}
          width={safeWidth}
          height={safeHeight}
          draggable={false}
          decoding="async"
          onError={() => setImageError(true)}
          className="pointer-events-none block h-full w-full object-fill"
        />

        <svg
          viewBox={`0 0 ${safeWidth} ${safeHeight}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          role="group"
          aria-label="Masterplan SVG markers"
        >
          {markers.map((marker) => {
            const meta = getMarkerCategoryStyle(marker);
            const isSelected = marker.id === selectedId || marker.id === hoveredId;
            const cx = marker.x * imageWidth;
            const cy = marker.y * imageHeight;
            const radius = isSelected ? 22 : 17;

            return (
              <g
                key={marker.id}
                transform={`translate(${cx}, ${cy}) scale(${pinScale})`}
                role="button"
                tabIndex={0}
                data-masterplan-pin={marker.code}
                aria-label={`${marker.code}: ${marker.title} (${meta.label}, ${marker.status})`}
                aria-pressed={marker.id === selectedId}
                onPointerEnter={() => onHoverMarker?.(marker.id)}
                onPointerLeave={() => onHoverMarker?.(null)}
                onFocus={() => onHoverMarker?.(marker.id)}
                onBlur={() => onHoverMarker?.(null)}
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
                {/* Soft halo ring for selected/hovered marker */}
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

      {/* Floating public marker popover card — smart corner placement avoids clipping */}
      {!editable && popoverMarker ? (() => {
        const meta = getMarkerCategoryStyle(popoverMarker);
        const horizontalClass = popoverMarker.x > 0.5 ? 'left-3' : 'right-3';
        const verticalClass = popoverMarker.y > 0.55 ? 'top-3' : 'bottom-3';
        const showImg = Boolean(popoverMarker.imageUrl && !popoverImgError);

        return (
          <div
            key={popoverMarker.id}
            role="dialog"
            aria-label={`${popoverMarker.title} details`}
            data-masterplan-popover
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className={`absolute ${horizontalClass} ${verticalClass} z-20 hidden w-[264px] overflow-hidden rounded-sm border border-[#7B5822]/45 bg-[#FAF8F4]/98 text-ink shadow-[0_18px_40px_-14px_rgba(15,27,22,0.55)] backdrop-blur-sm sm:block`}
          >
            {showImg ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-muted">
                <img
                  src={popoverMarker.imageUrl}
                  alt={popoverMarker.imageAlt || popoverMarker.title}
                  onError={() => setPopoverImgError(true)}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
            <div className="p-3.5">
              <div className="flex items-start justify-between gap-2">
                <span
                  className="inline-flex items-center rounded-xs px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-inverse"
                  style={{ backgroundColor: meta.color }}
                >
                  {popoverMarker.code} · {meta.label}
                </span>
                {onClosePopover ? (
                  <button
                    type="button"
                    onClick={onClosePopover}
                    aria-label="Dismiss marker card"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-xs text-ink-muted hover:bg-surface-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <p className="mt-2 font-display text-lg font-medium leading-snug text-ink">
                {popoverMarker.title}
              </p>
              {popoverMarker.description ? (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary line-clamp-3">
                  {popoverMarker.description}
                </p>
              ) : null}
              {popoverMarker.areaLabel || popoverMarker.phaseLabel ? (
                <p className="mt-2 border-t border-border pt-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-muted">
                  {[popoverMarker.areaLabel, popoverMarker.phaseLabel].filter(Boolean).join(' · ')}
                </p>
              ) : null}
            </div>
          </div>
        );
      })() : null}

      {editable && addMode ? (
        <div className="pointer-events-none absolute left-3 top-3 rounded-sm bg-brand px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-inverse shadow-sm">
          Click anywhere on plan to place marker
        </div>
      ) : null}
    </div>
  );
}
