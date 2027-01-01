import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import gsap from 'gsap';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { LivingFramesSectionData, ProjectAmenity } from '@/types';

export interface AmenitiesCarouselProps {
  readonly amenities: readonly ProjectAmenity[];
  readonly sectionCopy?: Omit<LivingFramesSectionData, 'slides'>;
  readonly isDemoData?: boolean;
}

const STRIP_HEIGHT = 56;
const STRIP_GAP = 10;
const STRIP_PITCH = STRIP_HEIGHT + STRIP_GAP;
const DESKTOP_VISIBLE_STRIPS = 8;
const DWELL_MS = 1900;
const GLIDE_MS = 820;
const MANUAL_EASE_MS = 560;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Normalizes any pixel offset into [0, loopHeight).
 */
function wrapOffset(value: number, loopHeight: number): number {
  if (loopHeight <= 0) return 0;
  return ((value % loopHeight) + loopHeight) % loopHeight;
}

/**
 * Exact reference Amenities layout:
 * - Static editorial copy on the left (zero Prev/Next, Pause/Play, Focus Mode, counter, or changing details panel).
 * - Single vertical column of full-width compact horizontal image strips on the right.
 * - Single authoritative requestAnimationFrame loop handles smooth continuous dwell-and-glide auto-scrolling
 *   with seamless modulo looping (never pauses on hover, never calls scrollIntoView, stops work off-screen).
 */
export function AmenitiesCarousel({
  amenities,
  sectionCopy,
  isDemoData = false,
}: AmenitiesCarouselProps) {
  const reducedMotion = useReducedMotion();

  const orderedSlides = useMemo(() => {
    const hasExplicitOrder = amenities.some((s) => typeof s.order === 'number');
    if (!hasExplicitOrder) return amenities;
    return [...amenities].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [amenities]);

  const count = orderedSlides.length;
  const shouldLoop = count > DESKTOP_VISIBLE_STRIPS;
  const loopHeight = count * STRIP_PITCH;

  const [activeIndex, setActiveIndex] = useState(0);

  const sectionRef = useRef<HTMLElement>(null);
  const editorialRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  // Single authoritative animation controller state (refs prevent React re-render timer churn).
  const activeIndexRef = useRef(0);
  const isInViewportRef = useRef(false);
  const isPageHiddenRef = useRef(typeof document !== 'undefined' && document.hidden);
  const reducedMotionRef = useRef(reducedMotion);
  const offsetRef = useRef(0);
  const modeRef = useRef<'dwell' | 'glide' | 'manual'>('dwell');
  const modeElapsedRef = useRef(0);
  const animFromRef = useRef(0);
  const animToRef = useRef(0);
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion && trackRef.current) {
      trackRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  const applyTrackTransform = useCallback(
    (rawOffset: number) => {
      const el = trackRef.current;
      if (!el || !shouldLoop || loopHeight <= 0) return;
      const y = wrapOffset(rawOffset, loopHeight);
      el.style.transform = `translate3d(0, ${-y.toFixed(2)}px, 0)`;
    },
    [shouldLoop, loopHeight],
  );

  // Select any card manually: sync scroll smoothly & continue auto-progression after normal dwell.
  const selectStrip = useCallback(
    (index: number) => {
      if (count === 0) return;
      const targetIdx = ((index % count) + count) % count;
      activeIndexRef.current = targetIdx;
      setActiveIndex(targetIdx);

      if (!shouldLoop || reducedMotionRef.current) return;

      const currentWrapped = wrapOffset(offsetRef.current, loopHeight);
      const targetOffset = targetIdx * STRIP_PITCH;

      // Shortest signed path around the seamless loop so clicks never jump abruptly.
      let delta = targetOffset - currentWrapped;
      if (delta > loopHeight / 2) delta -= loopHeight;
      if (delta < -loopHeight / 2) delta += loopHeight;

      animFromRef.current = currentWrapped;
      animToRef.current = currentWrapped + delta;
      modeRef.current = Math.abs(delta) < 1 ? 'dwell' : 'manual';
      modeElapsedRef.current = 0;
    },
    [count, shouldLoop, loopHeight],
  );

  // Viewport visibility + one-shot subtle editorial entrance.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      isInViewportRef.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewportRef.current = entry.isIntersecting;

        if (entry.isIntersecting && !hasEnteredRef.current) {
          hasEnteredRef.current = true;
          if (!reducedMotionRef.current && editorialRef.current && viewportRef.current) {
            gsap.fromTo(
              [editorialRef.current, viewportRef.current],
              { opacity: 0, y: 18 },
              {
                opacity: 1,
                y: 0,
                duration: 0.72,
                stagger: 0.09,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
            );
          }
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Tab visibility tracking.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      isPageHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Single authoritative rAF controller — never recreated on activeIndex changes, never pauses on hover.
  useEffect(() => {
    if (count <= 1) return;

    let rafId = 0;
    let lastTs = performance.now();
    applyTrackTransform(offsetRef.current);

    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;

      const active =
        isInViewportRef.current && !isPageHiddenRef.current && !reducedMotionRef.current;

      if (active) {
        modeElapsedRef.current += dt;

        if (!shouldLoop) {
          // Few items fit cleanly without scrolling — keep subtle active highlight advancing.
          if (modeElapsedRef.current >= DWELL_MS + GLIDE_MS) {
            modeElapsedRef.current = 0;
            const nextIdx = (activeIndexRef.current + 1) % count;
            activeIndexRef.current = nextIdx;
            setActiveIndex(nextIdx);
          }
        } else if (modeRef.current === 'dwell') {
          if (modeElapsedRef.current >= DWELL_MS) {
            modeRef.current = 'glide';
            modeElapsedRef.current = 0;
            const base = wrapOffset(offsetRef.current, loopHeight);
            animFromRef.current = base;
            animToRef.current = base + STRIP_PITCH;
          }
        } else if (modeRef.current === 'glide') {
          const t = Math.min(1, modeElapsedRef.current / GLIDE_MS);
          const nextY = animFromRef.current + (animToRef.current - animFromRef.current) * easeInOutCubic(t);
          offsetRef.current = wrapOffset(nextY, loopHeight);
          applyTrackTransform(offsetRef.current);

          if (t >= 1) {
            const snappedIdx = Math.round(offsetRef.current / STRIP_PITCH) % count;
            offsetRef.current = snappedIdx * STRIP_PITCH;
            applyTrackTransform(offsetRef.current);
            if (snappedIdx !== activeIndexRef.current) {
              activeIndexRef.current = snappedIdx;
              setActiveIndex(snappedIdx);
            }
            modeRef.current = 'dwell';
            modeElapsedRef.current = 0;
          }
        } else if (modeRef.current === 'manual') {
          const t = Math.min(1, modeElapsedRef.current / MANUAL_EASE_MS);
          const nextY = animFromRef.current + (animToRef.current - animFromRef.current) * easeOutCubic(t);
          offsetRef.current = wrapOffset(nextY, loopHeight);
          applyTrackTransform(offsetRef.current);

          if (t >= 1) {
            const settledIdx = activeIndexRef.current;
            offsetRef.current = settledIdx * STRIP_PITCH;
            applyTrackTransform(offsetRef.current);
            modeRef.current = 'dwell';
            modeElapsedRef.current = 0;
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [count, shouldLoop, loopHeight, applyTrackTransform]);

  if (count === 0) return null;

  const eyebrow = sectionCopy?.eyebrow || 'Amenities & Shared Spaces';
  const headline = sectionCopy?.headline || 'Composed for unhurried daily rituals.';
  const subtitle = sectionCopy?.subtitle;
  const description =
    sectionCopy?.description ||
    'Every shared pavilion and landscaped terrace is calibrated for daily ease — balancing warm natural stone, generous volume, and effortless indoor-outdoor flow.';
  const ctaLabel = sectionCopy?.ctaLabel || 'Book a Visit';
  const ctaHref = sectionCopy?.ctaHref || '#enquire';

  const visibleDesktopHeight = Math.min(count, DESKTOP_VISIBLE_STRIPS) * STRIP_PITCH - STRIP_GAP;
  const visibleMobileHeight = Math.min(count, 6) * STRIP_PITCH - STRIP_GAP;

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      selectStrip(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      selectStrip(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectStrip(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectStrip(count - 1);
    }
  };

  const renderStrip = (slide: ProjectAmenity, idx: number, isClone: boolean) => {
    const isActive = idx === activeIndex;
    const key = isClone ? `clone-${slide.id}` : `primary-${slide.id}`;

    return (
      <button
        key={key}
        type="button"
        role={isClone ? undefined : 'option'}
        aria-selected={isClone ? undefined : isActive}
        aria-hidden={isClone ? true : undefined}
        tabIndex={isClone ? -1 : 0}
        onClick={() => selectStrip(idx)}
        style={{ height: `${STRIP_HEIGHT}px` }}
        data-amenity-strip={isClone ? 'clone' : 'primary'}
        data-amenity-index={idx}
        className={`group relative flex w-full shrink-0 cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-[3px] border px-5 text-left transition-[border-color,box-shadow] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B5822] ${
          isActive
            ? 'border-[#7B5822]/80 shadow-[0_6px_18px_-10px_rgba(20,35,29,0.45)]'
            : 'border-[#D8D0C0]/85 hover:border-[#7B5822]/55'
        }`}
      >
        {slide.media?.url ? (
          <img
            src={slide.media.url}
            alt=""
            aria-hidden="true"
            loading={idx < DESKTOP_VISIBLE_STRIPS ? 'eager' : 'lazy'}
            decoding="async"
            style={{ objectPosition: slide.focalPoint || '50% 50%' }}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out ${
              isActive ? 'scale-[1.03]' : 'group-hover:scale-[1.04]'
            }`}
          />
        ) : (
          <div className="pointer-events-none absolute inset-0 bg-[#2C3A33]" aria-hidden="true" />
        )}

        {/* Scrim for crisp text contrast */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            isActive
              ? 'bg-gradient-to-r from-[#12201A]/88 via-[#12201A]/62 to-[#12201A]/52'
              : 'bg-gradient-to-r from-[#16251F]/80 via-[#16251F]/54 to-[#16251F]/44 group-hover:from-[#12201A]/84'
          }`}
        />

        {/* Subtle active bronze accent bar on left edge */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[#C89B5B] transition-opacity duration-300 ${
            isActive ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="relative z-10 flex min-w-0 items-center gap-4">
          <span
            className={`shrink-0 font-mono text-[10.5px] font-semibold tabular-nums tracking-[0.14em] transition-colors ${
              isActive ? 'text-[#F0D5A0]' : 'text-[#DFC799]'
            }`}
          >
            {String(idx + 1).padStart(2, '0')}
          </span>
          <span className="truncate font-display text-[19px] font-medium leading-tight tracking-[0.005em] text-[#FAF8F4] sm:text-[21px]">
            {slide.name}
          </span>
        </div>

        <span className="relative z-10 hidden shrink-0 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#FAF8F4]/88 sm:inline">
          {slide.category}
        </span>
      </button>
    );
  };

  return (
    <section
      id="amenities"
      ref={sectionRef}
      style={{
        backgroundImage:
          'radial-gradient(64% 58% at 100% 0%, rgba(123, 88, 34, 0.05), transparent 72%)',
      }}
      className="relative scroll-mt-16 border-t border-[#E6DFD1] bg-[#FAF8F4] py-20 sm:py-24 lg:py-28"
      aria-label="Project amenities"
    >
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.40fr)_minmax(0,0.60fr)] lg:items-center lg:gap-14 xl:gap-16">
          {/* LEFT COLUMN — Static editorial content (matches reference screenshot exactly) */}
          <div ref={editorialRef} className="max-w-md">
            <div className="flex flex-wrap items-center gap-3">
              <span className="h-px w-8 bg-[#7B5822]" aria-hidden="true" />
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#7B5822]">
                {eyebrow}
              </p>
              {isDemoData ? (
                <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
                  · Illustrative
                </span>
              ) : null}
            </div>

            <h2 className="mt-5 font-display text-[36px] font-medium leading-[1.06] tracking-[-0.02em] text-ink sm:text-[44px] xl:text-[50px]">
              {headline}
            </h2>

            {subtitle ? (
              <p className="mt-4 font-display text-[20px] italic leading-[1.35] text-ink-secondary sm:text-[22px]">
                {subtitle}
              </p>
            ) : null}

            {description ? (
              <p className="mt-5 text-[15px] leading-[1.7] text-ink-secondary">{description}</p>
            ) : null}

            {ctaLabel && ctaHref ? (
              <a
                href={ctaHref}
                className="group mt-7 inline-flex items-center gap-2.5 border-b border-[#7B5822]/55 pb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#1A3128] transition-colors hover:border-[#1A3128] hover:text-[#7B5822]"
              >
                <span>{ctaLabel}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            ) : null}
          </div>

          {/* RIGHT COLUMN — Single vertical stack of full-width compact horizontal image strips */}
          <div ref={viewportRef} className="relative w-full min-w-0">
            <div
              role="listbox"
              aria-label={`All ${count} ${eyebrow}`}
              tabIndex={0}
              onKeyDown={handleListKeyDown}
              style={{
                ['--strip-mobile-h' as string]: `${visibleMobileHeight}px`,
                ['--strip-desktop-h' as string]: `${visibleDesktopHeight}px`,
              }}
              className={`relative w-full focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7B5822] ${
                shouldLoop && !reducedMotion
                  ? 'h-[var(--strip-mobile-h)] overflow-hidden sm:h-[var(--strip-desktop-h)]'
                  : 'max-h-[var(--strip-desktop-h)] overflow-y-auto pr-0.5'
              }`}
            >
              <div
                ref={trackRef}
                style={{ gap: `${STRIP_GAP}px` }}
                className="flex w-full flex-col will-change-transform"
              >
                {orderedSlides.map((slide, idx) => renderStrip(slide, idx, false))}
                {shouldLoop && !reducedMotion
                  ? orderedSlides.map((slide, idx) => renderStrip(slide, idx, true))
                  : null}
              </div>
            </div>

            {/* Subtle top/bottom fade masks so scrolling strips dissolve softly into ivory canvas */}
            {shouldLoop && !reducedMotion ? (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-[#FAF8F4]/70 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-[#FAF8F4]/85 to-transparent"
                />
              </>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
