import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Clock, Navigation } from 'lucide-react';
import { LANDMARK_CATEGORY_META, LANDMARK_CATEGORY_ORDER } from '@/data/connectivity';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { LandmarkCategory, LocationLandmark } from '@/types';
import { LANDMARK_ICON_MAP } from './landmarkIcons';

export interface ConnectivityAccordionProps {
  readonly landmarks: readonly LocationLandmark[];
  readonly expandedCategories: readonly LandmarkCategory[];
  readonly onToggleCategory: (category: LandmarkCategory) => void;
  readonly selectedLandmarkId: string | null;
  readonly hoveredLandmarkId?: string | null;
  readonly onSelectLandmark: (landmark: LocationLandmark) => void;
  readonly onHoverLandmark?: (landmarkId: string | null) => void;
}

export function ConnectivityAccordion({
  landmarks,
  expandedCategories,
  onToggleCategory,
  selectedLandmarkId,
  hoveredLandmarkId = null,
  onSelectLandmark,
  onHoverLandmark,
}: ConnectivityAccordionProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="divide-y divide-border overflow-hidden rounded-sm border border-border-strong bg-surface">
      {LANDMARK_CATEGORY_ORDER.map((category) => {
        const items = landmarks.filter((l) => l.category === category);
        const meta = LANDMARK_CATEGORY_META[category];
        const isOpen = expandedCategories.includes(category);
        const panelId = `connectivity-panel-${category}`;
        const buttonId = `connectivity-trigger-${category}`;

        return (
          <div key={category} className="bg-surface">
            <button
              id={buttonId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => onToggleCategory(category)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-muted/65 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold text-ink-inverse"
                  style={{ backgroundColor: meta.color }}
                >
                  {meta.shortCode}
                </span>
                <span className="truncate font-sans text-sm font-semibold text-ink">
                  {meta.label}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono text-[11px] text-ink-muted">{items.length}</span>
                <ChevronDown
                  className={`h-4 w-4 text-ink-secondary transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-brand' : ''
                  }`}
                  aria-hidden="true"
                />
              </div>
            </button>

            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE.editorial }}
                  className="overflow-hidden border-t border-border bg-surface-muted/35"
                >
                  {items.length > 0 ? (
                    <ul className="divide-y divide-border/70">
                      {items.map((landmark) => {
                        const isSelected = landmark.id === selectedLandmarkId;
                        const isHovered = landmark.id === hoveredLandmarkId;
                        const Icon = landmark.icon
                          ? LANDMARK_ICON_MAP[landmark.icon]
                          : LANDMARK_ICON_MAP[meta.defaultIcon];

                        return (
                          <li key={landmark.id}>
                            <button
                              type="button"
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
                              onClick={() => onSelectLandmark(landmark)}
                              className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5 ${
                                isSelected
                                  ? 'border-l-[3px] border-l-accent bg-accent-soft/75 text-ink'
                                  : isHovered
                                    ? 'border-l-[3px] border-l-[#2E4C61] bg-[#E3ECF1]/65 text-ink'
                                    : 'border-l-[3px] border-l-transparent hover:bg-surface-muted/80'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <Icon className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                                <span className="truncate text-sm font-medium text-ink">
                                  {landmark.name}
                                </span>
                              </span>

                              <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-ink-secondary">
                                {typeof landmark.distanceKm === 'number' ? (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Navigation className="h-2.5 w-2.5 text-accent" aria-hidden="true" />
                                    {landmark.distanceKm.toFixed(1)}k
                                  </span>
                                ) : null}
                                {typeof landmark.driveTimeMinutes === 'number' ? (
                                  <span
                                    className={`inline-flex items-center gap-0.5 rounded-xs px-1.5 py-0.5 ${
                                      isSelected
                                        ? 'bg-brand text-ink-inverse'
                                        : 'bg-surface text-brand'
                                    }`}
                                  >
                                    <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                                    {landmark.driveTimeMinutes}m
                                  </span>
                                ) : null}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="px-5 py-3 text-xs text-ink-muted">
                      No destinations configured in this category.
                    </p>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
