import { AnimatePresence, motion } from 'framer-motion';
import { Layers, MapPin, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Surface } from '@/components/ui/Surface';
import { getMarkerCategoryStyle, MARKER_STATUS_META } from '@/data/masterplan';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { MasterplanMarker } from '@/types';

export interface MasterplanDetailPanelProps {
  readonly marker: MasterplanMarker | null;
  readonly onClose?: () => void;
  readonly totalMarkers: number;
}

export function MasterplanDetailPanel({
  marker,
  onClose,
  totalMarkers,
}: MasterplanDetailPanelProps) {
  const reducedMotion = useReducedMotion();
  const markerStyle = marker ? getMarkerCategoryStyle(marker) : null;

  return (
    <Surface variant="elevated" className="flex h-full flex-col justify-between p-5 sm:p-6">
      <AnimatePresence mode="wait">
        {marker && markerStyle ? (
          <motion.div
            key={marker.id}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: MOTION_EASE.editorial }}
            className="flex flex-1 flex-col"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex h-7 items-center rounded-sm px-2.5 font-mono text-[11px] font-semibold text-ink-inverse"
                  style={{ backgroundColor: markerStyle.color }}
                >
                  {marker.code} · {markerStyle.label}
                </span>
                <Badge tone={MARKER_STATUS_META[marker.status].tone}>
                  {MARKER_STATUS_META[marker.status].label}
                </Badge>
              </div>

              {onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Clear selected marker"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border bg-surface text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {marker.imageUrl ? (
              <div className="mt-4 aspect-[16/10] w-full overflow-hidden rounded-sm border border-border bg-surface-muted">
                <img
                  src={marker.imageUrl}
                  alt={marker.imageAlt ?? marker.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}

            <h3 className="mt-4 font-display text-3xl font-medium leading-tight text-ink">
              {marker.title}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
              {marker.description}
            </p>

            {marker.areaLabel || marker.phaseLabel ? (
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
                {marker.areaLabel ? (
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                      Scale / Area
                    </dt>
                    <dd className="mt-1 text-xs font-semibold text-ink">{marker.areaLabel}</dd>
                  </div>
                ) : null}
                {marker.phaseLabel ? (
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                      Zone / Phase
                    </dt>
                    <dd className="mt-1 text-xs font-semibold text-ink">{marker.phaseLabel}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}

            <p className="mt-auto pt-5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
              Normalized Pos · x:{marker.x.toFixed(3)} · y:{marker.y.toFixed(3)}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="empty-panel"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="flex flex-1 flex-col items-start justify-center py-6"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-brand-soft text-brand">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-2xl font-medium text-ink">
              Select a marker to inspect
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Explore {totalMarkers} interactive SVG markers across towers, villas, clubhouse,
              amenities, entrances, and estate facilities.
            </p>
            <p className="mt-5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Scroll / pinch to zoom · Drag when zoomed
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Surface>
  );
}
