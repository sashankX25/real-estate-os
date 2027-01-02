import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import { getSectionThemeStyle } from '@/lib/theme/colorTheme';
import type { TestimonialItem } from '@/types';

export interface TestimonialsSectionProps {
  readonly enabled: boolean;
  readonly eyebrow?: string;
  readonly headline?: string;
  readonly description?: string;
  readonly items: readonly TestimonialItem[];
  readonly backgroundColor?: string;
  /** True only in Admin draft preview where permissionConfirmed is still present prior to server sanitization. */
  readonly requirePermissionFlag?: boolean;
}

const DEFAULT_EYEBROW = 'VOICES OF MERAKI';
const DEFAULT_HEADLINE = 'Every space leaves a story.';
const DEFAULT_DESCRIPTION =
  'The experiences, trust and perspectives of the people who have been part of our journey.';

const AUTOPLAY_INTERVAL_MS = 7500;
const SWIPE_THRESHOLD_PX = 48;

function getQuoteScaleClass(quote: string): string {
  const len = quote.trim().length;
  if (len <= 110) {
    return 'text-[1.75rem] leading-[1.24] sm:text-[2.2rem] sm:leading-[1.22] lg:text-[2.65rem] lg:leading-[1.18]';
  }
  if (len <= 220) {
    return 'text-[1.45rem] leading-[1.32] sm:text-[1.8rem] sm:leading-[1.28] lg:text-[2.1rem] lg:leading-[1.25]';
  }
  return 'text-[1.2rem] leading-[1.42] sm:text-[1.4rem] sm:leading-[1.4] lg:text-[1.58rem] lg:leading-[1.38]';
}

function getExcerpt(quote: string, maxChars = 128): string {
  const trimmed = quote.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars).replace(/\s+\S*$/, '')}…`;
}

function formatIndex(idx: number): string {
  return String(idx + 1).padStart(2, '0');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? 'M';
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Signature Meraki "Editorial Testimonial Stage" rendered immediately above the Corporate Footer.
 *
 * Strictly displays only eligible records:
 * - Approved, permission-confirmed (enforced server-side for public payloads), and published.
 * - Renders null when disabled or when zero eligible testimonials exist — never fabricates quotes.
 * - Uses semantic design tokens exclusively so all theme presets remain WCAG-readable.
 */
export function TestimonialsSection({
  enabled,
  eyebrow,
  headline,
  description,
  items,
  backgroundColor,
  requirePermissionFlag = false,
}: TestimonialsSectionProps) {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);

  const ordered = useMemo(() => {
    const eligible = items.filter(
      (item) =>
        item.approved === true &&
        (!requirePermissionFlag || item.permissionConfirmed === true) &&
        item.published === true &&
        item.quote.trim().length > 0 &&
        item.name.trim().length > 0,
    );
    return [
      ...eligible.filter((t) => t.featured),
      ...eligible.filter((t) => !t.featured),
    ];
  }, [items, requirePermissionFlag]);

  const count = ordered.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [hasEntered, setHasEntered] = useState(false);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [pageVisible, setPageVisible] = useState(
    () => (typeof document === 'undefined' ? true : document.visibilityState === 'visible'),
  );
  const [announceMode, setAnnounceMode] = useState<'off' | 'polite'>('off');

  // Clamp activeIndex cleanly if CMS items shrink during live editing.
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;

  useEffect(() => {
    if (safeIndex !== activeIndex) {
      setActiveIndex(safeIndex);
    }
  }, [safeIndex, activeIndex]);

  // IntersectionObserver gates entrance reveal and pauses optional autoplay offscreen.
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEntered(true);
        }
      },
      { threshold: 0.14 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, count]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const isAutoPlaying =
    count > 1 && !reducedMotion && inView && pageVisible && !hovered && !focused && !userPaused;

  const goTo = useCallback(
    (nextIdx: number, manual = true) => {
      if (count <= 1) return;
      const wrapped = ((nextIdx % count) + count) % count;
      if (wrapped === safeIndex) return;
      const forwardDist = (wrapped - safeIndex + count) % count;
      const backDist = (safeIndex - wrapped + count) % count;
      setDirection(forwardDist <= backDist ? 1 : -1);
      setActiveIndex(wrapped);
      if (manual) {
        setUserPaused(true);
        setAnnounceMode('polite');
      }
    },
    [count, safeIndex],
  );

  const goNext = useCallback(
    (manual = true) => {
      if (count <= 1) return;
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % count);
      if (manual) {
        setUserPaused(true);
        setAnnounceMode('polite');
      }
    },
    [count],
  );

  const goPrev = useCallback(
    (manual = true) => {
      if (count <= 1) return;
      setDirection(-1);
      setActiveIndex((prev) => (prev - 1 + count) % count);
      if (manual) {
        setUserPaused(true);
        setAnnounceMode('polite');
      }
    },
    [count],
  );

  // Single authoritative autoplay timer — never competes with user interaction.
  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setTimeout(() => {
      goNext(false);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, safeIndex, goNext]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (count <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext(true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev(true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(count - 1, true);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    pointerStartX.current = event.clientX;
    pointerStartY.current = event.clientY;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (count <= 1 || pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = event.clientX - pointerStartX.current;
    const dy = event.clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) goNext(true);
      else goPrev(true);
    }
  };

  const handlePointerCancel = () => {
    pointerStartX.current = null;
    pointerStartY.current = null;
  };

  if (!enabled || count === 0) return null;

  const displayEyebrow = eyebrow?.trim() || DEFAULT_EYEBROW;
  const displayHeadline = headline?.trim() || DEFAULT_HEADLINE;
  const displayDescription = description?.trim() || DEFAULT_DESCRIPTION;

  const activeItem = ordered[safeIndex];
  const prevItem = count >= 3 ? ordered[(safeIndex - 1 + count) % count] : null;
  const nextItem = count >= 2 ? ordered[(safeIndex + 1) % count] : null;
  const prevIdx = (safeIndex - 1 + count) % count;
  const nextIdx = (safeIndex + 1) % count;

  const revealInitial = reducedMotion ? false : { opacity: 0, y: 18 };
  const revealAnimate = hasEntered ? { opacity: 1, y: 0 } : reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 };

  const activeMetaLine = [activeItem.designation.trim(), activeItem.organization?.trim()]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      id="testimonials"
      ref={sectionRef}
      style={getSectionThemeStyle(backgroundColor)}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      aria-roledescription={count > 1 ? 'carousel' : undefined}
      aria-label="Client stories and testimonials"
      className="relative scroll-mt-16 overflow-x-clip border-t border-border bg-surface-muted py-24 sm:py-28 lg:py-32"
    >
      {/* Subtle architectural vertical margin hairline on wide screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
      />

      <Container>
        {/* Top Editorial Introduction & Stage Controls */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <motion.div
              initial={revealInitial}
              animate={revealAnimate}
              transition={{ duration: 0.55, ease: MOTION_EASE.editorial }}
              className="flex items-center gap-3.5"
            >
              <span className="h-px w-9 bg-accent" aria-hidden="true" />
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
                {displayEyebrow}
              </p>
            </motion.div>

            <motion.h2
              initial={revealInitial}
              animate={revealAnimate}
              transition={{ duration: 0.68, delay: 0.08, ease: MOTION_EASE.editorial }}
              className="mt-5 font-display text-[2.5rem] font-medium leading-[1.03] tracking-[-0.02em] text-ink sm:text-[3.25rem] lg:text-[3.75rem]"
            >
              {displayHeadline}
            </motion.h2>

            {displayDescription ? (
              <motion.p
                initial={revealInitial}
                animate={revealAnimate}
                transition={{ duration: 0.65, delay: 0.16, ease: MOTION_EASE.editorial }}
                className="mt-4 max-w-xl text-[15px] leading-[1.7] text-ink-secondary sm:text-base"
              >
                {displayDescription}
              </motion.p>
            ) : null}
          </div>

          {/* Minimalist Editorial Carousel Controls */}
          {count > 1 ? (
            <motion.div
              initial={revealInitial}
              animate={revealAnimate}
              transition={{ duration: 0.6, delay: 0.22, ease: MOTION_EASE.editorial }}
              className="flex items-center gap-5 self-start lg:self-end"
            >
              <div className="flex items-baseline gap-1.5 font-mono text-[11px] tabular-nums tracking-[0.16em]">
                <span className="text-sm font-semibold text-ink">{formatIndex(safeIndex)}</span>
                <span className="text-ink-muted">/</span>
                <span className="text-ink-muted">{formatIndex(count - 1)}</span>
              </div>

              <div className="flex items-center gap-2">
                {!reducedMotion ? (
                  <button
                    type="button"
                    onClick={() => setUserPaused((p) => !p)}
                    aria-label={userPaused ? 'Resume automatic rotation' : 'Pause automatic rotation'}
                    aria-pressed={userPaused}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-strong text-ink-secondary transition-colors duration-200 hover:border-accent hover:text-accent"
                  >
                    {userPaused ? (
                      <Play className="h-3.5 w-3.5 translate-x-[1px]" aria-hidden="true" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => goPrev(true)}
                  aria-label="Previous testimonial"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-strong text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-canvas"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => goNext(true)}
                  aria-label="Next testimonial"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-strong text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-canvas"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          ) : null}
        </div>

        {/* Asymmetrical Editorial Testimonial Stage */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          animate={hasEntered || reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.78, delay: 0.18, ease: MOTION_EASE.editorial }}
          className="mt-14 lg:mt-16"
        >
          {count === 1 ? (
            /* Single-Item Bespoke Monograph Composition */
            <div className="relative mx-auto max-w-5xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-2 top-2 -bottom-2 -right-2 hidden border border-border-strong/50 sm:block"
              />
              <article className="relative z-10 border border-border bg-surface p-8 sm:p-12 lg:p-16">
                {/* Left bronze accent rule */}
                <span
                  aria-hidden="true"
                  className="absolute inset-y-8 left-0 w-[2px] bg-accent sm:inset-y-12"
                />

              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
                <div className="lg:col-span-8">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="select-none font-display text-6xl leading-[0.7] text-accent/45 sm:text-7xl"
                    >
                      &ldquo;
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                      01 · Reflection
                    </span>
                  </div>

                  <blockquote
                    className={`mt-6 font-display font-medium tracking-[-0.015em] text-ink ${getQuoteScaleClass(activeItem.quote)}`}
                  >
                    {activeItem.quote}
                  </blockquote>
                </div>

                <div className="flex flex-col gap-5 border-t border-border pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                  {activeItem.portraitUrl?.trim() ? (
                    <div className="relative h-24 w-24 overflow-hidden rounded-sm border border-border sm:h-28 sm:w-28">
                      <img
                        src={activeItem.portraitUrl}
                        alt={activeItem.portraitAlt || activeItem.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-14 w-14 items-center justify-center rounded-sm border border-accent/40 font-display text-2xl font-medium text-accent"
                    >
                      {getInitials(activeItem.name)}
                    </div>
                  )}

                  <div>
                    <p className="font-sans text-base font-semibold tracking-[-0.01em] text-ink">
                      {activeItem.name}
                    </p>
                    {activeMetaLine ? (
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {activeMetaLine}
                      </p>
                    ) : null}
                    {activeItem.projectContext?.trim() ? (
                      <p className="mt-2.5 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                        <span className="h-px w-4 bg-accent/60" aria-hidden="true" />
                        <span>{activeItem.projectContext}</span>
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
            </div>
          ) : (
            /* Multi-Item Layered Editorial Stage */
            <div
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              style={{ touchAction: 'pan-y' }}
              className={`grid grid-cols-1 items-stretch gap-5 lg:gap-6 ${
                count >= 3 ? 'lg:grid-cols-12' : 'lg:grid-cols-12'
              }`}
            >
              {/* Cropped Previous Preview Layer (Desktop, 3+ items) */}
              {prevItem ? (
                <button
                  type="button"
                  onClick={() => goTo(prevIdx, true)}
                  aria-label={`View previous testimonial from ${prevItem.name}`}
                  className="group relative hidden cursor-pointer flex-col justify-between overflow-hidden border border-border bg-canvas/70 p-6 text-left opacity-70 transition-all duration-300 hover:border-accent/60 hover:opacity-100 lg:col-span-2 lg:flex"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tabular-nums tracking-[0.18em] text-accent">
                      {formatIndex(prevIdx)}
                    </span>
                    <ArrowLeft
                      className="h-3.5 w-3.5 text-ink-muted transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-accent"
                      aria-hidden="true"
                    />
                  </div>

                  <p className="my-6 line-clamp-5 font-display text-lg italic leading-snug text-ink-secondary">
                    &ldquo;{getExcerpt(prevItem.quote, 96)}&rdquo;
                  </p>

                  <div className="border-t border-border pt-3.5">
                    <p className="truncate text-xs font-semibold text-ink">{prevItem.name}</p>
                    {prevItem.designation.trim() ? (
                      <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                        {prevItem.designation}
                      </p>
                    ) : null}
                  </div>
                </button>
              ) : null}

              {/* Dominant Active Editorial Quotation Stage */}
              <div
                aria-live={announceMode}
                aria-atomic="true"
                className={`relative min-h-[340px] sm:min-h-[380px] lg:min-h-[420px] ${
                  count >= 3 ? 'lg:col-span-7' : 'lg:col-span-8'
                }`}
              >
                {/* Offset Architectural Depth Frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2 top-2 -bottom-2 -right-2 border border-border-strong/50"
                />

                <div className="relative flex h-full flex-col justify-between overflow-hidden border border-border bg-surface p-7 sm:p-10 lg:p-12">
                  {/* Top bronze accent indicator */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-accent via-accent/40 to-transparent"
                  />

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.article
                      key={activeItem.id}
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              x: direction * 18,
                              clipPath: 'inset(0% 0% 10% 0%)',
                            }
                      }
                      animate={
                        reducedMotion
                          ? { opacity: 1 }
                          : {
                              opacity: 1,
                              x: 0,
                              clipPath: 'inset(0% 0% 0% 0%)',
                            }
                      }
                      exit={
                        reducedMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              x: direction * -14,
                            }
                      }
                      transition={{
                        duration: reducedMotion ? 0.2 : 0.48,
                        ease: MOTION_EASE.editorial,
                      }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="select-none font-display text-5xl leading-[0.65] text-accent/50 sm:text-6xl"
                            >
                              &ldquo;
                            </span>
                            <span className="font-mono text-[10px] tabular-nums uppercase tracking-[0.2em] text-ink-muted">
                              {formatIndex(safeIndex)} · {activeItem.featured ? 'Featured Story' : 'Client Story'}
                            </span>
                          </div>
                          {activeItem.projectContext?.trim() ? (
                            <span className="hidden truncate font-mono text-[10px] uppercase tracking-[0.14em] text-accent sm:inline">
                              {activeItem.projectContext}
                            </span>
                          ) : null}
                        </div>

                        <motion.blockquote
                          initial={
                            reducedMotion
                              ? false
                              : { opacity: 0, clipPath: 'inset(12% 0% 0% 0%)', y: 10 }
                          }
                          animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0.15 : 0.56,
                            delay: reducedMotion ? 0 : 0.06,
                            ease: MOTION_EASE.editorial,
                          }}
                          className={`mt-6 font-display font-medium tracking-[-0.015em] text-ink sm:mt-7 ${getQuoteScaleClass(activeItem.quote)}`}
                        >
                          {activeItem.quote}
                        </motion.blockquote>
                      </div>

                      {/* Synchronised Author & Portrait Band */}
                      <motion.div
                        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: reducedMotion ? 0.15 : 0.45,
                          delay: reducedMotion ? 0 : 0.14,
                          ease: MOTION_EASE.editorial,
                        }}
                        className="mt-9 flex flex-wrap items-center justify-between gap-5 border-t border-border pt-6"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          {activeItem.portraitUrl?.trim() ? (
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sm border border-border sm:h-16 sm:w-16">
                              <img
                                src={activeItem.portraitUrl}
                                alt={activeItem.portraitAlt || activeItem.name}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-top"
                              />
                            </div>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-accent/45 font-display text-xl font-medium text-accent sm:h-14 sm:w-14"
                            >
                              {getInitials(activeItem.name)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate font-sans text-base font-semibold tracking-[-0.01em] text-ink">
                              {activeItem.name}
                            </p>
                            {activeMetaLine ? (
                              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary sm:text-[13px]">
                                {activeMetaLine}
                              </p>
                            ) : null}
                            {activeItem.projectContext?.trim() ? (
                              <p className="mt-1 truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-accent sm:hidden">
                                {activeItem.projectContext}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <span
                          aria-hidden="true"
                          className="hidden h-px w-12 bg-accent/55 sm:block"
                        />
                      </motion.div>
                    </motion.article>
                  </AnimatePresence>
                </div>
              </div>

              {/* Next Preview Layer (Desktop, 2+ items) */}
              {nextItem ? (
                <button
                  type="button"
                  onClick={() => goTo(nextIdx, true)}
                  aria-label={`View next testimonial from ${nextItem.name}`}
                  className={`group relative hidden cursor-pointer flex-col justify-between overflow-hidden border border-border bg-canvas/75 p-7 text-left opacity-80 transition-all duration-300 hover:border-accent/65 hover:opacity-100 lg:flex ${
                    count >= 3 ? 'lg:col-span-3' : 'lg:col-span-4'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                      <span className="tabular-nums">{formatIndex(nextIdx)}</span>
                      <span className="text-ink-muted">· Up Next</span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-ink-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-accent"
                      aria-hidden="true"
                    />
                  </div>

                  <p className="my-7 line-clamp-6 font-display text-xl italic leading-snug text-ink-secondary transition-colors duration-300 group-hover:text-ink">
                    &ldquo;{getExcerpt(nextItem.quote, 140)}&rdquo;
                  </p>

                  <div className="flex items-center gap-3.5 border-t border-border pt-4">
                    {nextItem.portraitUrl?.trim() ? (
                      <img
                        src={nextItem.portraitUrl}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="h-10 w-10 shrink-0 rounded-sm border border-border object-cover object-top"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{nextItem.name}</p>
                      {nextItem.designation.trim() || nextItem.organization?.trim() ? (
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {[nextItem.designation.trim(), nextItem.organization?.trim()]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              ) : null}
            </div>
          )}

          {/* Bottom Progress Chapter Indicator Strip */}
          {count > 1 ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Select testimonial"
                className="flex flex-1 items-center gap-2"
              >
                {ordered.map((item, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Show testimonial ${idx + 1} from ${item.name}`}
                      onClick={() => goTo(idx, true)}
                      className="group relative h-6 flex-1 max-w-[120px] cursor-pointer py-2.5 focus-visible:rounded-xs"
                    >
                      <span className="block h-[2px] w-full overflow-hidden bg-border-strong/55 transition-colors group-hover:bg-accent/50">
                        {isActive ? (
                          isAutoPlaying ? (
                            <motion.span
                              key={`bar-${safeIndex}-${userPaused ? 'p' : 'a'}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: AUTOPLAY_INTERVAL_MS / 1000, ease: 'linear' }}
                              className="block h-full origin-left bg-accent"
                            />
                          ) : (
                            <span className="block h-full w-full bg-accent" />
                          )
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted sm:hidden">
                Swipe to explore
              </p>
            </div>
          ) : null}
        </motion.div>
      </Container>
    </section>
  );
}
