import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, Pause, Play } from 'lucide-react';
import { useAutoAdvance } from '@/hooks/useAutoAdvance';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { MediaAsset } from '@/types';

export interface LayeredImageCarouselProps {
  readonly slides: readonly MediaAsset[];
  readonly intervalMs?: number;
  readonly theme?: 'dark' | 'light';
  readonly variant?: 'default' | 'compact';
  readonly ariaLabel?: string;
  readonly onActiveClick?: (slide: MediaAsset, index: number) => void;
  readonly onActiveChange?: (index: number, slide: MediaAsset) => void;
  readonly className?: string;
}

/** Calculates shortest circular distance from activeIndex to index. */
function circularOffset(index: number, activeIndex: number, count: number): number {
  let diff = index - activeIndex;
  if (diff > count / 2) diff -= count;
  if (diff < -count / 2) diff += count;
  return diff;
}

export function LayeredImageCarousel({
  slides,
  intervalMs = 2000,
  theme = 'dark',
  variant = 'default',
  ariaLabel = 'Layered architectural image carousel',
  onActiveClick,
  onActiveChange,
  className,
}: LayeredImageCarouselProps) {
  const count = slides.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const swipeStartRef = useRef<number | null>(null);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useAutoAdvance({
    count,
    intervalMs,
    paused: isHovered || isFocused || userPaused,
    onAdvance: goNext,
  });

  useEffect(() => {
    const slide = slides[activeIndex];
    if (slide && onActiveChange) {
      onActiveChange(activeIndex, slide);
    }
  }, [activeIndex, slides, onActiveChange]);

  if (count === 0) return null;

  const isDark = theme === 'dark';
  const isCompact = variant === 'compact';
  const activeSlide = slides[activeIndex];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = event.clientX;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (swipeStartRef.current === null) return;
    const dx = event.clientX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (Math.abs(dx) >= 44) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={cn('focus-visible:rounded-sm focus-visible:outline-offset-4', className)}
    >
      {/* Overlapping architectural card stack */}
      <div
        className={cn(
          'relative mx-auto flex w-full items-center justify-center overflow-x-clip',
          isCompact
            ? 'h-[260px] sm:h-[340px] lg:h-[400px]'
            : 'h-[300px] sm:h-[390px] lg:h-[460px]',
        )}
      >
        {slides.map((slide, index) => {
          const offset = circularOffset(index, activeIndex, count);
          const absOffset = Math.abs(offset);
          const isFront = offset === 0;
          const isVisible = absOffset <= 2;

          // Compact variant keeps flanking cards tucked cleanly inside a 58% split column.
          const xPercent = isCompact
            ? offset === 0
              ? 0
              : offset === 1
                ? 22
                : offset === -1
                  ? -22
                  : offset > 0
                    ? 36
                    : -36
            : offset === 0
              ? 0
              : offset === 1
                ? 36
                : offset === -1
                  ? -36
                  : offset > 0
                    ? 58
                    : -58;
          const scale = isFront ? 1 : absOffset === 1 ? (isCompact ? 0.87 : 0.84) : isCompact ? 0.74 : 0.7;
          const rotate = isFront ? 0 : offset > 0 ? absOffset * (isCompact ? 1.8 : 1.4) : -absOffset * (isCompact ? 1.8 : 1.4);
          const opacity = !isVisible ? 0 : isFront ? 1 : absOffset === 1 ? 0.76 : 0.4;
          const zIndex = isFront ? 30 : absOffset === 1 ? 20 : absOffset === 2 ? 10 : 0;

          return (
            <motion.button
              key={slide.id}
              type="button"
              aria-label={
                isFront
                  ? onActiveClick
                    ? `Expand active image: ${slide.caption ?? slide.alt}`
                    : `Active image ${index + 1}: ${slide.caption ?? slide.alt}`
                  : `Show image ${index + 1}: ${slide.caption ?? slide.alt}`
              }
              aria-hidden={!isVisible}
              tabIndex={isVisible ? 0 : -1}
              onClick={() => {
                if (isFront) {
                  onActiveClick?.(slide, index);
                } else {
                  setActiveIndex(index);
                }
              }}
              animate={{
                x: `${xPercent}%`,
                scale,
                rotate,
                opacity,
                zIndex,
              }}
              initial={false}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.62, ease: MOTION_EASE.editorial }
              }
              style={{ pointerEvents: isVisible ? 'auto' : 'none' }}
              className={cn(
                'group absolute aspect-[4/3] cursor-pointer overflow-hidden rounded-sm border text-left shadow-md will-change-transform',
                isCompact
                  ? 'w-[76%] max-w-[490px] sm:w-[74%]'
                  : 'w-[78%] max-w-[660px] sm:w-[68%] lg:w-[62%]',
                isDark
                  ? isFront
                    ? 'border-ink-inverse/35 bg-surface-deep'
                    : 'border-ink-inverse/15 bg-surface-deep'
                  : isFront
                    ? 'border-border-strong bg-surface'
                    : 'border-border bg-surface-muted',
              )}
            >
              <img
                src={slide.url}
                alt={slide.alt}
                width={slide.width}
                height={slide.height}
                draggable={false}
                loading="lazy"
                decoding="async"
                className={cn(
                  'h-full w-full object-cover object-center',
                  !reducedMotion && isFront ? 'transition-transform duration-700 ease-out group-hover:scale-[1.03]' : '',
                )}
              />

              {isFront ? (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface-deep/80 via-surface-deep/25 to-transparent"
                  />
                  {slide.caption ? (
                    <span className="pointer-events-none absolute bottom-4 left-4 right-14 truncate font-mono text-[11px] uppercase tracking-[0.1em] text-ink-inverse">
                      {slide.caption}
                    </span>
                  ) : null}
                  {onActiveClick ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-ink-inverse/40 bg-surface-deep/60 text-ink-inverse backdrop-blur-xs transition-colors group-hover:bg-canvas group-hover:text-brand"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                </>
              ) : (
                <div
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-10',
                    isDark ? 'bg-surface-deep/35 opacity-45' : 'bg-surface-deep/25 opacity-35',
                  )}
                />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Minimal editorial control bar */}
      <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'font-mono text-xs tracking-[0.12em]',
              isDark ? 'text-ink-inverse-muted' : 'text-ink-muted',
            )}
            aria-live="polite"
          >
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          {activeSlide?.caption ? (
            <span
              className={cn(
                'hidden max-w-[260px] truncate text-xs sm:inline',
                isDark ? 'text-ink-inverse/85' : 'text-ink-secondary',
              )}
            >
              {activeSlide.caption}
            </span>
          ) : null}
        </div>

        {/* Dot indicators */}
        {count > 1 ? (
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Select slide">
            {slides.map((slide, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Slide ${idx + 1}: ${slide.caption ?? slide.alt}`}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-all duration-300',
                    selected
                      ? isDark
                        ? 'w-7 bg-accent-soft'
                        : 'w-7 bg-brand'
                      : isDark
                        ? 'w-1.5 bg-ink-inverse/30 hover:bg-ink-inverse/60'
                        : 'w-1.5 bg-border-strong hover:bg-ink-muted',
                  )}
                />
              );
            })}
          </div>
        ) : null}

        {/* Prev / Play-Pause / Next */}
        {count > 1 ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className={cn(
                'inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border transition-colors',
                isDark
                  ? 'border-ink-inverse/30 text-ink-inverse hover:bg-ink-inverse hover:text-surface-deep'
                  : 'border-border-strong bg-surface text-ink hover:bg-brand hover:text-ink-inverse',
              )}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={
                reducedMotion
                  ? 'Autoplay paused for reduced motion'
                  : userPaused
                    ? 'Resume autoplay'
                    : 'Pause autoplay'
              }
              aria-pressed={userPaused}
              disabled={reducedMotion}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                isDark
                  ? 'border-ink-inverse/30 text-ink-inverse hover:bg-ink-inverse/15'
                  : 'border-border-strong bg-surface text-ink hover:bg-surface-muted',
              )}
            >
              {userPaused || reducedMotion ? (
                <>
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>{reducedMotion ? 'Paused' : 'Play'}</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  <span>Auto</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className={cn(
                'inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border transition-colors',
                isDark
                  ? 'border-ink-inverse/30 text-ink-inverse hover:bg-ink-inverse hover:text-surface-deep'
                  : 'border-border-strong bg-surface text-ink hover:bg-brand hover:text-ink-inverse',
              )}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
