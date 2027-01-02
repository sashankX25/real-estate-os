import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Clock, Navigation, Pause, Play, SkipForward } from 'lucide-react';
import { LANDMARK_CATEGORY_META, LANDMARK_CATEGORY_ORDER } from '@/data/connectivity';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { LandmarkCategory, LocationLandmark } from '@/types';
import { LANDMARK_ICON_MAP } from './landmarkIcons';
import type { ConnectivitySelectionMode } from './useConnectivityTour';

export interface ConnectivityAccordionProps {
  readonly landmarks: readonly LocationLandmark[];
  readonly expandedCategories: readonly LandmarkCategory[];
  readonly onToggleCategory: (category: LandmarkCategory) => void;
  readonly selectedLandmarkId: string | null;
  readonly hoveredLandmarkId?: string | null;
  readonly onSelectLandmark: (landmark: LocationLandmark) => void;
  readonly onHoverLandmark?: (landmarkId: string | null) => void;
  /** Optional shared guided-tour controls (rendered in the editorial header strip). */
  readonly tourControls?: {
    readonly isPlaying: boolean;
    readonly isEffectivePlaying: boolean;
    readonly progress: number;
    readonly currentIndex: number;
    readonly totalCount: number;
    readonly mode: ConnectivitySelectionMode;
    readonly onTogglePlayPause: () => void;
    readonly onNext: () => void;
  };
}

const MODE_LABEL: Record<ConnectivitySelectionMode, string> = {
  tour: 'Guided Tour',
  preview: 'Preview',
  locked: 'Selected',
  idle: 'Explore',
};

export function ConnectivityAccordion({
  landmarks,
  expandedCategories,
  onToggleCategory,
  selectedLandmarkId,
  hoveredLandmarkId = null,
  onSelectLandmark,
  onHoverLandmark,
  tourControls,
}: ConnectivityAccordionProps) {
  const reducedMotion = useReducedMotion();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activeRowId = hoveredLandmarkId ?? selectedLandmarkId;

  // Automatically scroll only the accordion list container (never hijacking window scroll).
  useEffect(() => {
    if (!activeRowId || !tourControls || tourControls.mode === 'preview') return;
    const timer = window.setTimeout(() => {
      const container = scrollAreaRef.current;
      const row = rowRefs.current.get(activeRowId);
      if (!container || !row) return;
      const cRect = container.getBoundingClientRect();
      const rRect = row.getBoundingClientRect();
      if (rRect.top < cRect.top || rRect.bottom > cRect.bottom) {
        const targetTop =
          container.scrollTop + (rRect.top - cRect.top) - container.clientHeight / 2 + rRect.height / 2;
        container.scrollTo({
          top: Math.max(0, targetTop),
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [activeRowId, expandedCategories, reducedMotion, tourControls]);

  return (
    <div className="flex flex-col overflow-hidden rounded-sm border border-border-strong bg-surface shadow-sm">
      {/* Editorial Guided Tour Control Strip */}
      {tourControls ? (
        <div className="relative border-b border-border-strong bg-[#F7F3EA] px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                    tourControls.isEffectivePlaying
                      ? 'bg-[#1F553E]'
                      : tourControls.mode === 'preview'
                        ? 'bg-[#2E4C61]'
                        : 'bg-accent'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
                  {MODE_LABEL[tourControls.mode]}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-ink-muted tabular-nums">
                {String(Math.min(tourControls.currentIndex + 1, Math.max(tourControls.totalCount, 1))).padStart(2, '0')}{' '}
                / {String(Math.max(tourControls.totalCount, 1)).padStart(2, '0')} destinations
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={tourControls.onTogglePlayPause}
                aria-label={tourControls.isPlaying ? 'Pause guided map tour' : 'Play guided map tour'}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-brand transition-colors hover:border-brand hover:bg-brand hover:text-ink-inverse"
              >
                {tourControls.isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={tourControls.onNext}
                aria-label="Next destination in guided tour"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-secondary transition-colors hover:border-brand hover:bg-surface-muted hover:text-brand"
                title="Next destination"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Hairline copper-gold tour progress bar */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-border"
          >
            <div
              className="h-full origin-left bg-accent transition-transform duration-100 ease-linear"
              style={{
                transform: `scaleX(${
                  tourControls.mode === 'locked' ? 1 : Math.min(1, Math.max(0, tourControls.progress))
                })`,
                opacity: tourControls.mode === 'preview' ? 0.45 : 1,
              }}
            />
          </div>
        </div>
      ) : null}

      {/* Scrollable category accordion */}
      <div
        ref={scrollAreaRef}
        className="divide-y divide-border lg:max-h-[580px] lg:overflow-y-auto"
      >
        {LANDMARK_CATEGORY_ORDER.map((category, categoryIdx) => {
          const items = landmarks.filter((l) => l.category === category);
          const meta = LANDMARK_CATEGORY_META[category];
          const CategoryIcon = LANDMARK_ICON_MAP[meta.defaultIcon];
          const isOpen = expandedCategories.includes(category);
          const hasActiveChild = items.some((item) => item.id === activeRowId);
          const panelId = `connectivity-panel-${category}`;
          const buttonId = `connectivity-trigger-${category}`;
          const indexLabel = String(categoryIdx + 1).padStart(2, '0');

          return (
            <div
              key={category}
              className={`transition-colors ${isOpen ? 'bg-[#FAF8F3]' : 'bg-surface'}`}
            >
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => onToggleCategory(category)}
                className={`group flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5 ${
                  isOpen
                    ? 'bg-[#EEF2ED]/80'
                    : hasActiveChild
                      ? 'bg-accent-soft/35 hover:bg-surface-muted/70'
                      : 'hover:bg-surface-muted/65'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent tabular-nums">
                    {indexLabel}
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border transition-colors"
                    style={{
                      backgroundColor: isOpen ? meta.color : meta.softBg,
                      borderColor: isOpen ? meta.color : 'rgba(26, 49, 40, 0.1)',
                      color: isOpen ? '#FAF8F4' : meta.color,
                    }}
                  >
                    <CategoryIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`block font-display text-[18px] font-medium leading-[1.15] tracking-[-0.01em] ${
                        isOpen ? 'text-brand' : 'text-ink'
                      }`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums transition-colors ${
                      isOpen
                        ? 'bg-brand/10 font-semibold text-brand'
                        : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {items.length}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-ink-secondary transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-brand' : 'group-hover:text-ink'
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
                    transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                    className="overflow-hidden border-t border-border/80 bg-[#FCFBF8]"
                  >
                    {items.length > 0 ? (
                      <ul className="divide-y divide-border/60">
                        {items.map((landmark, idx) => {
                          const isSelected = landmark.id === selectedLandmarkId;
                          const isHovered = landmark.id === hoveredLandmarkId;
                          const Icon =
                            (landmark.icon ? LANDMARK_ICON_MAP[landmark.icon] : undefined) ??
                            LANDMARK_ICON_MAP[meta.defaultIcon] ??
                            LANDMARK_ICON_MAP['map-pin'];

                          return (
                            <motion.li
                              key={landmark.id}
                              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.22,
                                delay: reducedMotion ? 0 : idx * 0.045,
                                ease: MOTION_EASE.editorial,
                              }}
                            >
                              <button
                                ref={(el) => {
                                  if (el) {
                                    rowRefs.current.set(landmark.id, el);
                                  } else {
                                    rowRefs.current.delete(landmark.id);
                                  }
                                }}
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
                                className={`flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5 ${
                                  isSelected && !isHovered
                                    ? 'border-l-[3px] border-l-accent bg-[#F3EADB] text-ink'
                                    : isHovered
                                      ? 'border-l-[3px] border-l-[#2E4C61] bg-[#E6EEF3] text-ink'
                                      : 'border-l-[3px] border-l-transparent hover:bg-surface-muted/75'
                                }`}
                              >
                                <span className="flex min-w-0 items-start gap-2.5">
                                  <Icon
                                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                      isSelected
                                        ? 'text-accent'
                                        : isHovered
                                          ? 'text-[#2E4C61]'
                                          : 'text-ink-muted'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="text-[13.5px] font-medium leading-snug text-ink">
                                    {landmark.name}
                                  </span>
                                </span>

                                <span className="flex shrink-0 flex-col items-end gap-0.5 font-mono tabular-nums">
                                  {typeof landmark.driveTimeMinutes === 'number' ? (
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-xs px-1.5 py-0.5 text-[10px] font-semibold ${
                                        isSelected && !isHovered
                                          ? 'bg-brand text-ink-inverse'
                                          : isHovered
                                            ? 'bg-[#2E4C61] text-ink-inverse'
                                            : 'bg-surface-muted text-brand'
                                      }`}
                                    >
                                      <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                                      {landmark.driveTimeMinutes} min
                                    </span>
                                  ) : null}
                                  {typeof landmark.distanceKm === 'number' ? (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] text-ink-muted">
                                      <Navigation className="h-2.5 w-2.5 text-accent" aria-hidden="true" />
                                      {landmark.distanceKm.toFixed(1)} km
                                    </span>
                                  ) : null}
                                </span>
                              </button>
                            </motion.li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="px-5 py-4 text-xs text-ink-muted">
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
    </div>
  );
}
