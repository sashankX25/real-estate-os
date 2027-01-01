import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type TouchEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { ProjectAmenity } from '@/types';

export type LivingFramesPersonality = 'energetic' | 'calm';

export interface CinematicLivingFramesProps {
  readonly sectionId: string;
  readonly eyebrow: string;
  readonly headline: string;
  readonly subtitle?: string;
  readonly description?: string;
  readonly ctaLabel?: string;
  readonly ctaHref?: string;
  readonly slides: readonly ProjectAmenity[];
  readonly personality?: LivingFramesPersonality;
  readonly isDemoData?: boolean;
  readonly ariaLabel: string;
}

const PERSONALITY_CONFIG = {
  energetic: {
    sectionBg: 'bg-[#FAF8F4]',
    borderClass: 'border-t border-[#E6DFD1]',
    autoplayMs: 3600,
    flexTransition: 'flex-grow 680ms cubic-bezier(0.25, 0.85, 0.25, 1)',
    overlayTransition: 'opacity 480ms cubic-bezier(0.25, 0.85, 0.25, 1)',
    crossfadeDuration: 0.56,
    captionDuration: 0.34,
    entranceDuration: 0.72,
    entranceY: 22,
    kenBurnsScale: 1.065,
    kenBurnsDuration: 4.8,
    progressColor: 'bg-[#7B5822]',
    accentRule: 'bg-[#7B5822]',
    eyebrowColor: 'text-[#7B5822]',
    activeRing: 'border-[#7B5822]/55',
    inactiveOverlay: 'bg-gradient-to-r from-[#14231D]/86 via-[#14231D]/62 to-[#14231D]/52',
    activeOverlay: 'bg-gradient-to-t from-[#101D18]/86 via-[#101D18]/24 to-transparent',
    stripHover: 'hover:border-[#7B5822]/70',
    activeBadgeBg: 'bg-[#FAF8F4]/94 text-[#1A3128]',
    subtleGradient:
      'radial-gradient(64% 58% at 100% 0%, rgba(123, 88, 34, 0.055), transparent 72%)',
  },
  calm: {
    sectionBg: 'bg-[#F2EFE8]',
    borderClass: 'border-y border-[#E2DACB]',
    autoplayMs: 5200,
    flexTransition: 'flex-grow 980ms cubic-bezier(0.22, 1, 0.36, 1)',
    overlayTransition: 'opacity 720ms cubic-bezier(0.22, 1, 0.36, 1)',
    crossfadeDuration: 0.88,
    captionDuration: 0.56,
    entranceDuration: 0.96,
    entranceY: 16,
    kenBurnsScale: 1.04,
    kenBurnsDuration: 6.4,
    progressColor: 'bg-[#1A3128]',
    accentRule: 'bg-[#1A3128]/70',
    eyebrowColor: 'text-[#1A3128]',
    activeRing: 'border-[#1A3128]/45',
    inactiveOverlay: 'bg-gradient-to-r from-[#162720]/82 via-[#1E352B]/56 to-[#1E352B]/46',
    activeOverlay: 'bg-gradient-to-t from-[#13221C]/80 via-[#13221C]/20 to-transparent',
    stripHover: 'hover:border-[#1A3128]/45',
    activeBadgeBg: 'bg-[#E9EFEA]/94 text-[#1A3128]',
    subtleGradient:
      'radial-gradient(68% 60% at 0% 100%, rgba(26, 49, 40, 0.06), transparent 72%)',
  },
} as const;

/** Above 6 slides, a fixed 600px vertical flex stack crushes every row to its min-height floor. */
const MAX_PURE_STACK_SLIDES = 6;

export function CinematicLivingFrames({
  sectionId,
  eyebrow,
  headline,
  subtitle,
  description,
  ctaLabel,
  ctaHref,
  slides,
  personality = 'energetic',
  isDemoData = false,
  ariaLabel,
}: CinematicLivingFramesProps) {
  const cfg = PERSONALITY_CONFIG[personality];
  const reducedMotion = useReducedMotion();

  const orderedSlides = useMemo(() => {
    const hasExplicitOrder = slides.some((s) => typeof s.order === 'number');
    if (!hasExplicitOrder) return slides;
    return [...slides].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [slides]);

  const count = orderedSlides.length;
  const useDeckLayout = count > MAX_PURE_STACK_SLIDES;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => !reducedMotion && count > 1);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );
  const [focusModeOpen, setFocusModeOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  const sectionRef = useRef<HTMLElement>(null);
  const editorialColRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const activeImgRefs = useRef<Array<HTMLImageElement | null>>([]);
  const deckImgRef = useRef<HTMLImageElement | null>(null);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);
  const lastSwitchAtRef = useRef(0);

  const safeActiveIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;

  useEffect(() => {
    if (activeIndex >= count && count > 0) setActiveIndex(0);
  }, [activeIndex, count]);

  useEffect(() => {
    if (reducedMotion) setIsPlaying(false);
  }, [reducedMotion]);

  const selectSlide = useCallback(
    (nextIndex: number, fromUser = false) => {
      if (count <= 1) return;
      const wrapped = ((nextIndex % count) + count) % count;
      if (wrapped === safeActiveIndex) return;

      // Throttle rapid programmatic/pointer transitions lightly to prevent flicker.
      const now = performance.now();
      if (fromUser && now - lastSwitchAtRef.current < 140) return;
      lastSwitchAtRef.current = now;

      elapsedRef.current = 0;
      setProgress(0);
      lastTickRef.current = null;
      setActiveIndex(wrapped);
    },
    [count, safeActiveIndex],
  );

  const goPrev = useCallback(() => selectSlide(safeActiveIndex - 1, true), [selectSlide, safeActiveIndex]);
  const goNext = useCallback(() => selectSlide(safeActiveIndex + 1, true), [selectSlide, safeActiveIndex]);

  // Viewport visibility observer — triggers one-shot entrance + gates autoplay cleanly.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInViewport(true);
      setHasEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsInViewport(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEntered(true);
        }
      },
      { threshold: 0.14 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One-shot GSAP entrance animation when section enters viewport (never reverts/re-snaps).
  useEffect(() => {
    if (!hasEntered || reducedMotion) return;
    const editorial = editorialColRef.current;
    const stack = stackRef.current;
    if (!editorial || !stack) return;

    const tl = gsap.timeline({
      defaults: { ease: personality === 'energetic' ? 'power3.out' : 'power2.out' },
    });

    tl.fromTo(
      editorial,
      { opacity: 0, y: cfg.entranceY },
      { opacity: 1, y: 0, duration: cfg.entranceDuration, clearProps: 'transform,opacity' },
      0,
    ).fromTo(
      stack,
      { opacity: 0, y: cfg.entranceY * 1.15 },
      { opacity: 1, y: 0, duration: cfg.entranceDuration * 1.08, clearProps: 'transform,opacity' },
      0.08,
    );

    return () => {
      tl.kill();
    };
  }, [hasEntered, reducedMotion, cfg.entranceDuration, cfg.entranceY, personality]);

  // Subtle GPU-only Ken Burns scale on active inner <img> (never touches flex/layout properties).
  useEffect(() => {
    if (count === 0 || reducedMotion || !hasEntered) return;

    const targetImg = useDeckLayout ? deckImgRef.current : activeImgRefs.current[safeActiveIndex];
    if (!targetImg) return;

    // Ease inactive images in pure stack back to neutral without snapping.
    if (!useDeckLayout) {
      activeImgRefs.current.forEach((img, idx) => {
        if (img && idx !== safeActiveIndex) {
          gsap.to(img, { scale: 1, duration: 0.65, ease: 'power2.out', overwrite: 'auto' });
        }
      });
    }

    const tween = gsap.fromTo(
      targetImg,
      { scale: personality === 'energetic' ? 1.03 : 1.015 },
      {
        scale: cfg.kenBurnsScale,
        duration: cfg.kenBurnsDuration,
        ease: personality === 'energetic' ? 'sine.out' : 'none',
        overwrite: 'auto',
      },
    );

    return () => {
      tween.kill();
    };
  }, [
    safeActiveIndex,
    count,
    reducedMotion,
    hasEntered,
    useDeckLayout,
    cfg.kenBurnsScale,
    cfg.kenBurnsDuration,
    personality,
  ]);

  // Tab visibility observer
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      setIsPageHidden(document.hidden);
      lastTickRef.current = null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Preload next slide image silently so crossfades never show blank frames.
  useEffect(() => {
    if (count <= 1 || typeof Image === 'undefined') return;
    const nextUrl = orderedSlides[(safeActiveIndex + 1) % count]?.media?.url;
    if (!nextUrl) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = nextUrl;
  }, [orderedSlides, safeActiveIndex, count]);

  // Focus Mode Escape key + scroll lock
  useEffect(() => {
    if (!focusModeOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFocusModeOpen(false);
        returnFocusRef.current?.focus();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [focusModeOpen, goNext, goPrev]);

  // Single rAF-driven autoplay timer
  const isEffectivelyPlaying =
    isPlaying &&
    !isHovered &&
    !isFocusWithin &&
    isInViewport &&
    !isPageHidden &&
    !focusModeOpen &&
    !reducedMotion &&
    count > 1;

  useEffect(() => {
    if (!isEffectivelyPlaying) {
      lastTickRef.current = null;
      return;
    }

    let frameId = 0;
    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      } else {
        const delta = Math.min(250, now - lastTickRef.current);
        lastTickRef.current = now;
        elapsedRef.current += delta;

        if (elapsedRef.current >= cfg.autoplayMs) {
          elapsedRef.current = 0;
          setProgress(0);
          selectSlide(safeActiveIndex + 1, false);
        } else {
          setProgress(elapsedRef.current / cfg.autoplayMs);
        }
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
      lastTickRef.current = null;
    };
  }, [isEffectivelyPlaying, cfg.autoplayMs, selectSlide, safeActiveIndex]);

  if (count === 0) return null;

  const active = orderedSlides[safeActiveIndex];
  const nextIndex = (safeActiveIndex + 1) % count;

  const handleContainerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (focusModeOpen) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === ' ') {
      if ((event.target as HTMLElement)?.tagName !== 'BUTTON') {
        event.preventDefault();
        setIsPlaying((p) => !p);
      }
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      setFocusModeOpen(true);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  // Pure stack proportional weights — always sum to a fixed container height with flex-basis: 0px.
  const activeWeight = count <= 2 ? 3.8 : count === 3 ? 4.6 : 5.2;
  const inactiveWeight = 1;

  return (
    <section
      id={sectionId}
      ref={sectionRef}
      style={{ backgroundImage: cfg.subtleGradient }}
      className={`relative scroll-mt-16 py-20 sm:py-24 lg:py-28 ${cfg.sectionBg} ${cfg.borderClass}`}
      aria-label={ariaLabel}
    >
      <Container>
        <div
          tabIndex={0}
          onKeyDown={handleContainerKeyDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={() => setIsFocusWithin(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsFocusWithin(false);
            }
          }}
          aria-roledescription="carousel"
          className="grid grid-cols-1 gap-10 focus-visible:rounded-sm focus-visible:outline-offset-8 lg:grid-cols-[minmax(0,0.40fr)_minmax(0,0.60fr)] lg:items-center lg:gap-12 xl:gap-16"
        >
          {/* Fixed Editorial Column (~40%) — reserved height prevents vertical jump */}
          <div
            ref={editorialColRef}
            className="flex flex-col justify-between lg:h-[600px] lg:py-2"
          >
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`h-px w-8 ${cfg.accentRule}`} aria-hidden="true" />
                <p className={`font-mono text-[11px] font-medium uppercase tracking-[0.2em] ${cfg.eyebrowColor}`}>
                  {eyebrow}
                </p>
                {isDemoData ? (
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
                    · Illustrative
                  </span>
                ) : null}
              </div>

              <h2 className="mt-3.5 font-display text-[34px] font-medium leading-[1.06] tracking-[-0.02em] text-ink sm:text-[42px] xl:text-[44px]">
                {headline}
              </h2>

              {subtitle ? (
                <p className="mt-2.5 font-display text-lg italic leading-snug text-ink-secondary sm:text-[20px]">
                  {subtitle}
                </p>
              ) : null}

              {description ? (
                <p className="mt-3.5 max-w-md text-[14px] leading-[1.6] text-ink-secondary line-clamp-5">
                  {description}
                </p>
              ) : null}

              {ctaLabel && ctaHref ? (
                <a
                  href={ctaHref}
                  className="group mt-4 inline-flex items-center gap-2.5 border-b border-[#7B5822]/55 pb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#1A3128] transition-colors hover:border-[#1A3128] hover:text-[#7B5822]"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </a>
              ) : null}
            </div>

            {/* Active frame caption (reserved min-height prevents layout shift) + controls */}
            <div className="mt-6 border-t border-[#DCD3C4] pt-3.5 lg:mt-4">
              <div className="relative min-h-[104px]">
                <AnimatePresence mode="sync" initial={false}>
                  <motion.div
                    key={active.id}
                    initial={
                      reducedMotion
                        ? false
                        : { opacity: 0, y: personality === 'energetic' ? 10 : 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reducedMotion
                        ? undefined
                        : { opacity: 0, y: personality === 'energetic' ? -6 : -4 }
                    }
                    transition={{
                      duration: cfg.captionDuration,
                      ease: MOTION_EASE.editorial,
                    }}
                    className="absolute inset-x-0 top-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7B5822]">
                        {active.category}
                      </span>
                      <span
                        className="font-mono text-[11px] tabular-nums tracking-[0.12em] text-ink-muted"
                        aria-live="polite"
                      >
                        {String(safeActiveIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate font-display text-2xl font-medium text-ink sm:text-[26px]">
                      {active.name}
                    </h3>
                    {active.description ? (
                      <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink-secondary line-clamp-2">
                        {active.description}
                      </p>
                    ) : null}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Progress hairline */}
              <div
                className="mt-4 h-[2px] w-full overflow-hidden bg-[#DDD5C7]"
                aria-hidden="true"
              >
                <div
                  className={`h-full origin-left ${cfg.progressColor}`}
                  style={{
                    transform: `scaleX(${isEffectivelyPlaying ? progress : 1})`,
                    opacity: isEffectivelyPlaying ? 1 : 0.35,
                    transition: isEffectivelyPlaying ? 'none' : 'transform 260ms ease',
                  }}
                />
              </div>

              {/* Minimal controls row */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={count <= 1}
                    aria-label={`Previous ${personality === 'calm' ? 'environment frame' : 'amenity'}`}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[#D4CBBA] bg-[#FAF8F4]/70 text-[#1A3128] transition-colors hover:border-[#1A3128] hover:bg-[#1A3128] hover:text-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={count <= 1}
                    aria-label={`Next ${personality === 'calm' ? 'environment frame' : 'amenity'}`}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[#D4CBBA] bg-[#FAF8F4]/70 text-[#1A3128] transition-colors hover:border-[#1A3128] hover:bg-[#1A3128] hover:text-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {count > 1 && !reducedMotion ? (
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? 'Pause autoplay' : 'Play autoplay'}
                      className="ml-1 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-[#D4CBBA] bg-[#FAF8F4]/70 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#1A3128] transition-colors hover:border-[#7B5822] hover:text-[#7B5822]"
                    >
                      {isPlaying ? (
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
                  ) : null}
                </div>

                <button
                  ref={returnFocusRef}
                  type="button"
                  onClick={() => setFocusModeOpen(true)}
                  aria-label="Open fullscreen focus mode"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#1A3128] transition-colors hover:text-[#7B5822]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Focus Mode</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column (~60%) — fixed height eliminates vertical page shifting */}
          <div
            ref={stackRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={
              useDeckLayout
                ? 'flex h-[540px] flex-col gap-3 sm:h-[580px] lg:h-[600px]'
                : 'flex h-[460px] flex-col gap-2.5 overflow-hidden sm:h-[540px] lg:h-[600px]'
            }
          >
            {useDeckLayout ? (
              <>
                {/* Large Expanding Hero Frame — overlapping crossfade eliminates blank frames */}
                <button
                  type="button"
                  onClick={() => setFocusModeOpen(true)}
                  aria-label={`${active.name} — active frame. Click to open Focus Mode.`}
                  className={`group relative h-[320px] w-full shrink-0 cursor-pointer overflow-hidden rounded-sm border text-left shadow-[0_18px_42px_-24px_rgba(26,49,40,0.38)] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B5822] sm:h-[365px] lg:h-[390px] ${cfg.activeRing}`}
                >
                  <AnimatePresence initial={false} mode="sync">
                    <motion.div
                      key={active.id}
                      initial={
                        reducedMotion
                          ? false
                          : { opacity: 0, scale: personality === 'energetic' ? 1.04 : 1.02 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reducedMotion ? undefined : { opacity: 0 }}
                      transition={{
                        duration: cfg.crossfadeDuration,
                        ease: MOTION_EASE.editorial,
                      }}
                      className="absolute inset-0"
                    >
                      {active.media?.url ? (
                        <img
                          ref={deckImgRef}
                          src={active.media.url}
                          alt={active.media.alt || active.name}
                          width={active.media.width}
                          height={active.media.height}
                          loading="eager"
                          decoding="async"
                          style={{ objectPosition: active.focalPoint || '50% 50%' }}
                          className="h-full w-full object-cover will-change-transform"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#E7E1D5] text-sm text-ink-muted">
                          {active.name}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  <div
                    className={`pointer-events-none absolute inset-0 ${cfg.activeOverlay}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] ${cfg.progressColor}`}
                    aria-hidden="true"
                  />

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
                    <div className="min-w-0">
                      <span
                        className={`inline-block rounded-xs px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] ${cfg.activeBadgeBg}`}
                      >
                        {String(safeActiveIndex + 1).padStart(2, '0')} · {active.category}
                      </span>
                      <p className="mt-2 truncate font-display text-2xl font-medium text-[#FAF8F4] sm:text-[32px]">
                        {active.name}
                      </p>
                    </div>
                    <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#FAF8F4]/35 bg-[#101D18]/45 text-[#FAF8F4] backdrop-blur-xs transition-colors group-hover:bg-[#FAF8F4] group-hover:text-[#1A3128] sm:inline-flex">
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>

                {/* Fixed-height compact strip deck holding ALL slides (no page scroll jump) */}
                <div className="flex min-h-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
                      All {count} Spaces
                    </span>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7B5822]">
                      Scroll to explore
                    </span>
                  </div>
                  <div
                    className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
                    role="listbox"
                    aria-label={`All ${count} ${eyebrow}`}
                  >
                    {orderedSlides.map((slide, idx) => {
                      const isActive = idx === safeActiveIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onClick={() => selectSlide(idx, true)}
                          className={`group relative flex h-[54px] shrink-0 cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-sm border px-3 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B5822] ${
                            isActive
                              ? `${cfg.activeRing} ring-1 ring-[#7B5822]/45 shadow-sm`
                              : `border-[#DCD3C4]/85 ${cfg.stripHover}`
                          }`}
                        >
                          {slide.media?.url ? (
                            <img
                              src={slide.media.url}
                              alt=""
                              aria-hidden="true"
                              loading={idx === nextIndex ? 'eager' : 'lazy'}
                              decoding="async"
                              style={{ objectPosition: slide.focalPoint || '50% 50%' }}
                              className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out ${
                                isActive ? 'scale-[1.03]' : 'group-hover:scale-[1.04]'
                              }`}
                            />
                          ) : null}
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                              isActive
                                ? 'bg-gradient-to-r from-[#1A3128]/92 via-[#1A3128]/74 to-[#1A3128]/58'
                                : cfg.inactiveOverlay
                            }`}
                          />
                          {isActive ? (
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-y-0 left-0 w-[3.5px] ${cfg.progressColor}`}
                            />
                          ) : null}
                          <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                            <span className={`font-mono text-[10px] font-semibold tabular-nums tracking-[0.1em] ${isActive ? 'text-[#F0D9AA]' : 'text-[#E6CFA3]'}`}>
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="truncate font-display text-[17px] font-medium leading-tight text-[#FAF8F4]">
                              {slide.name}
                            </span>
                          </div>
                          <span className="relative z-10 hidden shrink-0 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#FAF8F4]/90 xl:inline">
                            {slide.category}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* Pure Vertical Expanding Image Stack (<= 6 slides) — constant-sum smooth flex-grow */
              orderedSlides.map((slide, idx) => {
                const isActive = idx === safeActiveIndex;
                const shouldEagerLoad = isActive || idx === nextIndex;
                const focal = slide.focalPoint || '50% 50%';

                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => (isActive ? setFocusModeOpen(true) : selectSlide(idx, true))}
                    aria-pressed={isActive}
                    aria-label={
                      isActive
                        ? `${slide.name} — active frame. Click to open Focus Mode.`
                        : `View ${slide.name} (${slide.category})`
                    }
                    style={{
                      flexGrow: isActive ? activeWeight : inactiveWeight,
                      flexShrink: 1,
                      flexBasis: '0px',
                      minHeight: 0,
                      transition: reducedMotion
                        ? 'none'
                        : `${cfg.flexTransition}, border-color 320ms ease, box-shadow 420ms ease`,
                    }}
                    className={`group relative w-full cursor-pointer overflow-hidden rounded-sm border text-left will-change-[flex-grow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B5822] ${
                      isActive
                        ? `${cfg.activeRing} shadow-[0_18px_42px_-24px_rgba(26,49,40,0.38)]`
                        : `border-[#DCD3C4]/80 ${cfg.stripHover}`
                    }`}
                  >
                    {slide.media?.url ? (
                      <img
                        ref={(el) => {
                          activeImgRefs.current[idx] = el;
                        }}
                        src={slide.media.url}
                        alt={slide.media.alt || slide.name}
                        width={slide.media.width}
                        height={slide.media.height}
                        loading={shouldEagerLoad ? 'eager' : 'lazy'}
                        decoding="async"
                        style={{ objectPosition: focal }}
                        className="h-full w-full object-cover will-change-transform"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#E7E1D5] text-xs text-ink-muted">
                        {slide.name}
                      </div>
                    )}

                    {/* Both scrims stay mounted and crossfade smoothly — zero popping */}
                    <div
                      className={`pointer-events-none absolute inset-0 ${cfg.activeOverlay}`}
                      style={{
                        opacity: isActive ? 1 : 0,
                        transition: reducedMotion ? 'none' : cfg.overlayTransition,
                      }}
                      aria-hidden="true"
                    />
                    <div
                      className={`pointer-events-none absolute inset-0 ${cfg.inactiveOverlay}`}
                      style={{
                        opacity: isActive ? 0 : 1,
                        transition: reducedMotion ? 'none' : cfg.overlayTransition,
                      }}
                      aria-hidden="true"
                    />

                    {/* Bronze / forest active bar */}
                    <span
                      className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] ${cfg.progressColor}`}
                      style={{
                        opacity: isActive ? 1 : 0,
                        transition: reducedMotion ? 'none' : cfg.overlayTransition,
                      }}
                      aria-hidden="true"
                    />

                    {/* Expanded active caption — fades smoothly instead of abrupt mount/unmount */}
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive ? 'translateY(0)' : 'translateY(8px)',
                        transition: reducedMotion
                          ? 'none'
                          : 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      aria-hidden={!isActive}
                    >
                      <div className="min-w-0">
                        <span
                          className={`inline-block rounded-xs px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] ${cfg.activeBadgeBg}`}
                        >
                          {String(idx + 1).padStart(2, '0')} · {slide.category}
                        </span>
                        <p className="mt-2 truncate font-display text-2xl font-medium text-[#FAF8F4] sm:text-[30px]">
                          {slide.name}
                        </p>
                      </div>

                      <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#FAF8F4]/35 bg-[#101D18]/45 text-[#FAF8F4] backdrop-blur-xs transition-colors group-hover:bg-[#FAF8F4] group-hover:text-[#1A3128] sm:inline-flex">
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>

                    {/* Inactive compact strip label — crossfades out cleanly as card expands */}
                    <div
                      className="pointer-events-none absolute inset-0 flex items-center justify-between gap-3 px-4 sm:px-5"
                      style={{
                        opacity: isActive ? 0 : 1,
                        transition: reducedMotion
                          ? 'none'
                          : 'opacity 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      aria-hidden={isActive}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="font-mono text-[10.5px] font-semibold tabular-nums tracking-[0.12em] text-[#E6CFA3]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate font-display text-lg font-medium tracking-[0.005em] text-[#FAF8F4] sm:text-xl">
                          {slide.name}
                        </span>
                      </div>
                      <span className="hidden shrink-0 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#FAF8F4]/80 sm:inline">
                        {slide.category}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Container>

      {/* Fullscreen Focus Mode Lightbox — Escape restores exact stack state */}
      <AnimatePresence>
        {focusModeOpen ? (
          <motion.div
            key={`${sectionId}-focus-mode`}
            role="dialog"
            aria-modal="true"
            aria-label={`${eyebrow} Focus Mode`}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE.editorial }}
            className="fixed inset-0 z-50 flex flex-col bg-[#0F1B16]/96 p-4 text-[#FAF8F4] backdrop-blur-md sm:p-8"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between gap-4 border-b border-[#FAF8F4]/15 pb-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D7B780]">
                  {eyebrow} · Focus Mode
                </p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-[#FAF8F4]/75">
                  {String(safeActiveIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')} ·{' '}
                  {active.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFocusModeOpen(false);
                  returnFocusRef.current?.focus();
                }}
                aria-label="Close focus mode"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#FAF8F4]/30 text-[#FAF8F4] transition-colors hover:bg-[#FAF8F4] hover:text-[#1A3128]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Full image stage */}
            <div className="relative flex min-h-0 flex-1 items-center justify-center py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                  className="flex h-full w-full max-w-5xl items-center justify-center"
                >
                  {active.media?.url ? (
                    <img
                      src={active.media.url}
                      alt={active.media.alt || active.name}
                      style={{ objectPosition: active.focalPoint || '50% 50%' }}
                      className="max-h-full max-w-full rounded-sm object-contain shadow-2xl"
                    />
                  ) : null}
                </motion.div>
              </AnimatePresence>

              {count > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous slide in focus mode"
                    className="absolute left-0 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#FAF8F4]/25 bg-[#0F1B16]/75 text-[#FAF8F4] transition-colors hover:bg-[#FAF8F4] hover:text-[#1A3128] sm:left-4"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next slide in focus mode"
                    className="absolute right-0 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#FAF8F4]/25 bg-[#0F1B16]/75 text-[#FAF8F4] transition-colors hover:bg-[#FAF8F4] hover:text-[#1A3128] sm:right-4"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>

            {/* Caption footer */}
            <div className="mx-auto w-full max-w-3xl border-t border-[#FAF8F4]/15 pt-4 text-center">
              <h3 className="font-display text-2xl font-medium text-[#FAF8F4] sm:text-3xl">
                {active.name}
              </h3>
              {active.description ? (
                <p className="mt-1.5 text-sm leading-relaxed text-[#FAF8F4]/75">
                  {active.description}
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
