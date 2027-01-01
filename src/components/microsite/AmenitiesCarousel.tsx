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

const INACTIVE_H = 52;
const ACTIVE_H = 184;
const STRIP_GAP = 8;
const INACTIVE_PITCH = INACTIVE_H + STRIP_GAP; // 60px
const DESKTOP_VISIBLE_INACTIVE = 7;
const MOBILE_VISIBLE_INACTIVE = 4;
const DWELL_MS = 2800;
const SCROLL_EASE_MS = 560;
const HOVER_DEBOUNCE_MS = 110;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Exact reference Amenities layout with TRUE in-place vertical card expansion:
 * - Left column: static editorial content (eyebrow, serif headline, italic supporting line, description, Book a Visit CTA).
 *   No Prev/Next, Pause/Play, Focus Mode, counter panel, or separate changing active-item viewer.
 * - Right column: single vertical stack of full-width horizontal image strips.
 *   Inactive strips remain compact (52px); the active strip smoothly expands in place (184px)
 *   revealing a larger image framing and short description while neighbouring strips smoothly reposition.
 * - Single authoritative requestAnimationFrame loop synchronises auto-advance + smooth viewport scrolling
 *   inside a constant-height window (zero page-height jumps, never pauses on hover, zero scrollIntoView calls).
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

  // Single authoritative active index (autoplay + manual click share this state).
  const [activeIndex, setActiveIndex] = useState(0);
  // Subtle debounced hover preview never alters activeIndex or pauses autoplay.
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const editorialRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const activeIndexRef = useRef(0);
  const isInViewportRef = useRef(false);
  const isPageHiddenRef = useRef(typeof document !== 'undefined' && document.hidden);
  const reducedMotionRef = useRef(reducedMotion);
  const dwellElapsedRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const scrollFromRef = useRef(0);
  const scrollToRef = useRef(0);
  const scrollAnimElapsedRef = useRef(SCROLL_EASE_MS);
  const hasEnteredRef = useRef(false);
  const hoverTimerRef = useRef<number | null>(null);
  const allowHoverPreviewRef = useRef(true);
  const viewportHeightRef = useRef<number>(
    ACTIVE_H + DESKTOP_VISIBLE_INACTIVE * INACTIVE_H + DESKTOP_VISIBLE_INACTIVE * STRIP_GAP,
  );

  // Constant viewport height eliminates layout jumps regardless of which strip is expanded.
  const desktopContainerH = useMemo(() => {
    if (count === 0) return 0;
    const inactiveVisible = Math.min(Math.max(0, count - 1), DESKTOP_VISIBLE_INACTIVE);
    return ACTIVE_H + inactiveVisible * INACTIVE_H + inactiveVisible * STRIP_GAP;
  }, [count]);

  const mobileContainerH = useMemo(() => {
    if (count === 0) return 0;
    const inactiveVisible = Math.min(Math.max(0, count - 1), MOBILE_VISIBLE_INACTIVE);
    return ACTIVE_H + inactiveVisible * INACTIVE_H + inactiveVisible * STRIP_GAP;
  }, [count]);

  // Total track height is ALWAYS identical because exactly 1 card is ACTIVE_H and (count - 1) are INACTIVE_H.
  const totalTrackH = useMemo(() => {
    if (count === 0) return 0;
    return ACTIVE_H + (count - 1) * INACTIVE_H + (count - 1) * STRIP_GAP;
  }, [count]);

  const visualActiveIndex = hoveredIndex !== null ? hoveredIndex : activeIndex;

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

  const computeDesiredScroll = useCallback(
    (idx: number) => {
      const vpH = viewportRef.current?.clientHeight || viewportHeightRef.current || desktopContainerH;
      const maxScroll = Math.max(0, totalTrackH - vpH);
      if (maxScroll <= 0) return 0;

      // Keep the expanded active card comfortably anchored near the top with 1 preceding compact strip visible when possible.
      const cardTop = idx * INACTIVE_PITCH;
      const contextAbove = idx > 0 ? INACTIVE_PITCH * 0.65 : 0;
      return Math.min(maxScroll, Math.max(0, cardTop - contextAbove));
    },
    [totalTrackH, desktopContainerH],
  );

  const easeScrollToIndex = useCallback(
    (idx: number) => {
      if (reducedMotionRef.current) return;
      const target = computeDesiredScroll(idx);
      scrollFromRef.current = scrollOffsetRef.current;
      scrollToRef.current = target;
      scrollAnimElapsedRef.current = 0;
    },
    [computeDesiredScroll],
  );

  const selectStrip = useCallback(
    (index: number) => {
      if (count === 0) return;
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      const nextIdx = ((index % count) + count) % count;
      activeIndexRef.current = nextIdx;
      allowHoverPreviewRef.current = false;
      setActiveIndex(nextIdx);
      setHoveredIndex(null);
      dwellElapsedRef.current = 0;
      easeScrollToIndex(nextIdx);
    },
    [count, easeScrollToIndex],
  );

  // Measure actual responsive viewport height (desktop vs mobile).
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const sync = () => {
      viewportHeightRef.current = vp.clientHeight || desktopContainerH;
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [desktopContainerH]);

  // Viewport visibility + one-shot subtle entrance.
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
                duration: 0.7,
                stagger: 0.08,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
            );
          }
        }
      },
      { threshold: 0.14 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Tab visibility observer.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      isPageHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  // Single authoritative rAF loop: never recreated on activeIndex changes, never pauses on hover.
  useEffect(() => {
    if (count <= 1) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;

      const active =
        isInViewportRef.current && !isPageHiddenRef.current && !reducedMotionRef.current;

      if (active) {
        // 1. Advance dwell timer and loop seamlessly from last item back to 0.
        dwellElapsedRef.current += dt;
        if (dwellElapsedRef.current >= DWELL_MS) {
          dwellElapsedRef.current = 0;
          const nextIdx = (activeIndexRef.current + 1) % count;
          activeIndexRef.current = nextIdx;
          setActiveIndex(nextIdx);
          easeScrollToIndex(nextIdx);
        }

        // 2. Smoothly glide vertical track translate3d to keep expanded card visible.
        if (scrollAnimElapsedRef.current < SCROLL_EASE_MS && trackRef.current) {
          scrollAnimElapsedRef.current = Math.min(SCROLL_EASE_MS, scrollAnimElapsedRef.current + dt);
          const t = easeOutCubic(scrollAnimElapsedRef.current / SCROLL_EASE_MS);
          const y = scrollFromRef.current + (scrollToRef.current - scrollFromRef.current) * t;
          scrollOffsetRef.current = y;
          trackRef.current.style.transform = `translate3d(0, ${-y.toFixed(2)}px, 0)`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [count, easeScrollToIndex]);

  if (count === 0) return null;

  const eyebrow = sectionCopy?.eyebrow || 'Amenities & Shared Spaces';
  const headline = sectionCopy?.headline || 'Composed for unhurried daily rituals.';
  const subtitle = sectionCopy?.subtitle;
  const description =
    sectionCopy?.description ||
    'Every shared pavilion and landscaped terrace is calibrated for daily ease — balancing warm natural stone, generous volume, and effortless indoor-outdoor flow.';
  const ctaLabel = sectionCopy?.ctaLabel || 'Book a Visit';
  const ctaHref = sectionCopy?.ctaHref || '#enquire';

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

  const handlePointerEnterStrip = (idx: number) => {
    if (!allowHoverPreviewRef.current || scrollAnimElapsedRef.current < SCROLL_EASE_MS) return;
    if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredIndex(idx);
    }, HOVER_DEBOUNCE_MS);
  };

  const handlePointerMoveList = () => {
    if (!allowHoverPreviewRef.current && scrollAnimElapsedRef.current >= SCROLL_EASE_MS) {
      allowHoverPreviewRef.current = true;
    }
  };

  const handlePointerLeaveList = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredIndex(null);
  };

  const needsScroll = totalTrackH > desktopContainerH;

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
          {/* LEFT COLUMN — Static editorial content only */}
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

          {/* RIGHT COLUMN — Single vertical stack with TRUE in-place expansion */}
          <div className="relative w-full min-w-0">
            <div
              ref={viewportRef}
              role="listbox"
              aria-label={`All ${count} ${eyebrow}`}
              tabIndex={0}
              onKeyDown={handleListKeyDown}
              onPointerMove={handlePointerMoveList}
              onPointerLeave={handlePointerLeaveList}
              style={{
                ['--amen-mobile-h' as string]: `${mobileContainerH}px`,
                ['--amen-desktop-h' as string]: `${desktopContainerH}px`,
              }}
              className={`relative w-full focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7B5822] ${
                reducedMotion
                  ? 'max-h-[var(--amen-desktop-h)] overflow-y-auto pr-0.5'
                  : 'h-[var(--amen-mobile-h)] overflow-hidden sm:h-[var(--amen-desktop-h)]'
              }`}
            >
              <div
                ref={trackRef}
                style={{ gap: `${STRIP_GAP}px` }}
                className="flex w-full flex-col will-change-transform"
              >
                {orderedSlides.map((slide, idx) => {
                  const isExpanded = idx === visualActiveIndex;
                  const isAuthoritativeActive = idx === activeIndex;

                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="option"
                      aria-selected={isAuthoritativeActive}
                      data-amenity-strip="primary"
                      data-amenity-index={idx}
                      data-expanded={isExpanded ? 'true' : 'false'}
                      onClick={() => selectStrip(idx)}
                      onPointerEnter={() => handlePointerEnterStrip(idx)}
                      style={{
                        height: `${isExpanded ? ACTIVE_H : INACTIVE_H}px`,
                        transition: reducedMotion
                          ? 'none'
                          : 'height 560ms cubic-bezier(0.22, 1, 0.36, 1), border-color 320ms ease, box-shadow 420ms ease',
                      }}
                      className={`group relative flex w-full shrink-0 cursor-pointer overflow-hidden rounded-[3px] border text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B5822] ${
                        isExpanded
                          ? 'border-[#7B5822]/80 shadow-[0_14px_34px_-18px_rgba(20,35,29,0.52)]'
                          : 'border-[#D8D0C0]/85 hover:border-[#7B5822]/55'
                      }`}
                    >
                      {slide.media?.url ? (
                        <img
                          src={slide.media.url}
                          alt={slide.media.alt || slide.name}
                          width={slide.media.width}
                          height={slide.media.height}
                          loading={idx < 8 ? 'eager' : 'lazy'}
                          decoding="async"
                          style={{
                            objectPosition: slide.focalPoint || '50% 50%',
                            transform: isExpanded ? 'scale(1.03)' : 'scale(1)',
                            transition: reducedMotion
                              ? 'none'
                              : 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <div className="pointer-events-none absolute inset-0 bg-[#2C3A33]" aria-hidden="true" />
                      )}

                      {/* Crossfading scrims: rich vertical gradient when expanded, calm horizontal scrim when compact */}
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: isExpanded ? 1 : 0,
                          transition: reducedMotion ? 'none' : 'opacity 420ms ease',
                        }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1A15]/90 via-[#12201A]/34 to-[#12201A]/18"
                      />
                      <div
                        aria-hidden="true"
                        style={{
                          opacity: isExpanded ? 0 : 1,
                          transition: reducedMotion ? 'none' : 'opacity 360ms ease',
                        }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#16251F]/84 via-[#16251F]/58 to-[#16251F]/48"
                      />

                      {/* Left bronze accent bar on expanded card */}
                      <span
                        aria-hidden="true"
                        style={{
                          opacity: isExpanded ? 1 : 0,
                          transition: reducedMotion ? 'none' : 'opacity 300ms ease',
                        }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-[3.5px] bg-[#C89B5B]"
                      />

                      {/* Compact single-line header (fades out cleanly while expanded panel fades in) */}
                      <div
                        aria-hidden={isExpanded}
                        style={{
                          opacity: isExpanded ? 0 : 1,
                          transition: reducedMotion ? 'none' : 'opacity 220ms ease',
                        }}
                        className="pointer-events-none absolute inset-0 flex items-center justify-between gap-4 px-5"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <span className="shrink-0 font-mono text-[10.5px] font-semibold tabular-nums tracking-[0.14em] text-[#DFC799]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate font-display text-[19px] font-medium leading-tight text-[#FAF8F4] sm:text-[20px]">
                            {slide.name}
                          </span>
                        </div>
                        <span className="hidden shrink-0 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#FAF8F4]/88 sm:inline">
                          {slide.category}
                        </span>
                      </div>

                      {/* Expanded content inside the card (stays mounted & crossfades smoothly — zero pop) */}
                      <div
                        aria-hidden={!isExpanded}
                        style={{
                          opacity: isExpanded ? 1 : 0,
                          transform: isExpanded ? 'translateY(0)' : 'translateY(8px)',
                          transition: reducedMotion
                            ? 'none'
                            : 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1) 90ms, transform 460ms cubic-bezier(0.22, 1, 0.36, 1) 60ms',
                        }}
                        className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center rounded-xs bg-[#FAF8F4]/92 px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums uppercase tracking-[0.14em] text-[#1A3128]">
                            {String(idx + 1).padStart(2, '0')} · {slide.category}
                          </span>
                        </div>
                        <div className="max-w-lg">
                          <h3 className="font-display text-2xl font-medium leading-tight text-[#FAF8F4] sm:text-[28px]">
                            {slide.name}
                          </h3>
                          {slide.description ? (
                            <p className="mt-1.5 text-[13px] leading-relaxed text-[#FAF8F4]/88 line-clamp-2">
                              {slide.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtle top/bottom fade masks when list scrolls vertically */}
            {needsScroll && !reducedMotion ? (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-[#FAF8F4]/65 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#FAF8F4]/80 to-transparent"
                />
              </>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
