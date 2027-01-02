import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { LayeredImageCarousel } from '@/components/ui/LayeredImageCarousel';
import { Section } from '@/components/ui/Section';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { gsap, MOTION_EASE, withScrollMotion } from '@/lib/motion';
import type { MediaAsset, ProjectHighlightsSectionData, ProjectStatItem } from '@/types';

export interface ProjectHighlightsSectionProps {
  readonly data: ProjectHighlightsSectionData;
  readonly isDemoData?: boolean;
  readonly sectionId?: string;
}

function formatStat(value: number, stat: ProjectStatItem): string {
  const decimals = stat.decimals ?? 0;
  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : new Intl.NumberFormat('en-IN').format(Math.round(value));
  return `${stat.prefix ?? ''}${formatted}${stat.suffix}`;
}

export function ProjectHighlightsSection({
  data,
  sectionId = 'overview',
}: ProjectHighlightsSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stackParallaxRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const slides = data.slides ?? [];
  const slideCount = slides.length;
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleActiveChange = useCallback((index: number) => {
    setActiveSlideIndex(index);
  }, []);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const showPrev = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + slideCount) % slideCount));
  }, [slideCount]);
  const showNext = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % slideCount));
  }, [slideCount]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      else if (event.key === 'ArrowLeft') showPrev();
      else if (event.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  // Staggered text reveals, count-up stats, and subtle parallax depth on the compact stack.
  useEffect(() => {
    return withScrollMotion(sectionRef.current, () => {
      gsap.from('[data-hl-reveal]', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      });

      const stats = data.stats ?? [];
      const counterEls = sectionRef.current?.querySelectorAll<HTMLElement>('[data-hl-stat]');
      counterEls?.forEach((el) => {
        const index = Number(el.dataset.hlStat);
        const stat = stats[index];
        if (!stat) return;
        const proxy = { val: 0 };
        gsap.to(proxy, {
          val: stat.target,
          duration: 1.25,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = formatStat(proxy.val, stat);
          },
          onComplete: () => {
            el.textContent = formatStat(stat.target, stat);
          },
        });
      });

      if (stackParallaxRef.current) {
        gsap.fromTo(
          stackParallaxRef.current,
          { y: -14 },
          {
            y: 14,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      }
    });
  }, [data.stats]);

  const activeSlide: MediaAsset | undefined = slides[activeSlideIndex];
  const lightboxAsset: MediaAsset | null =
    lightboxIndex !== null ? (slides[lightboxIndex] ?? null) : null;

  return (
    <Section
      id={sectionId}
      tone="canvas"
      spacing="spacious"
      className="scroll-mt-16 overflow-x-clip border-b border-border"
    >
      <Container>
        <div
          ref={sectionRef}
          className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14"
        >
          {/* Left editorial column (~42%) */}
          <div className="lg:col-span-5">
            <div data-hl-reveal className="flex flex-wrap items-center gap-2.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                {data.eyebrow}
              </p>
            </div>

            <h2
              data-hl-reveal
              className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl"
            >
              {data.headline}
            </h2>

            {data.locationLabel ? (
              <p
                data-hl-reveal
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>{data.locationLabel}</span>
              </p>
            ) : null}

            <p
              data-hl-reveal
              className="mt-5 text-base leading-relaxed text-ink-secondary"
            >
              {data.introduction}
            </p>

            {data.description ? (
              <p
                data-hl-reveal
                className="mt-3 text-sm leading-relaxed text-ink-muted"
              >
                {data.description}
              </p>
            ) : null}

            {/* Animated project statistics */}
            {data.stats && data.stats.length > 0 ? (
              <dl
                data-hl-reveal
                className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-border py-5 sm:grid-cols-4 lg:grid-cols-2"
              >
                {data.stats.map((stat, idx) => (
                  <div key={stat.id}>
                    <dd
                      data-hl-stat={idx}
                      className="font-display text-3xl font-medium leading-none tracking-[-0.015em] text-ink sm:text-4xl"
                    >
                      {formatStat(stat.target, stat)}
                    </dd>
                    <dt className="mt-1.5 text-xs font-medium text-ink-secondary">{stat.label}</dt>
                  </div>
                ))}
              </dl>
            ) : null}

            {/* Key highlights list — deduplicated against animated statistics shown above */}
            {(() => {
              const statLabels = new Set(
                (data.stats ?? []).map((s) => s.label.toLowerCase().replace(/[^a-z0-9]/g, '')),
              );
              const uniqueHighlights = data.highlights
                .filter((item) => {
                  const key = item.label.toLowerCase().replace(/[^a-z0-9]/g, '');
                  return key.length > 0 && !statLabels.has(key);
                })
                .slice(0, 4);
              if (uniqueHighlights.length === 0) return null;
              return (
                <ul
                  data-hl-reveal
                  className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2"
                >
                  {uniqueHighlights.map((item) => (
                    <li key={item.id} className="border-l-2 border-accent/65 pl-3">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-ink">{item.value}</span>
                    </li>
                  ))}
                </ul>
              );
            })()}

            {/* Synchronised active slide note + CTA */}
            <div data-hl-reveal className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              {activeSlide ? (
                <div className="min-w-0 flex-1">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                    Now Viewing · {String(activeSlideIndex + 1).padStart(2, '0')} /{' '}
                    {String(slideCount).padStart(2, '0')}
                  </span>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={activeSlide.id}
                      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.25, ease: MOTION_EASE.editorial }}
                      className="mt-0.5 truncate text-xs font-medium text-ink-secondary"
                    >
                      {activeSlide.caption ?? activeSlide.alt}
                    </motion.p>
                  </AnimatePresence>
                </div>
              ) : null}

              {data.cta ? (
                <a
                  href={data.cta.href}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-xs font-medium uppercase tracking-[0.12em] text-ink-inverse transition-colors hover:bg-brand-hover"
                >
                  <span>{data.cta.label}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>

          {/* Right visual stack column (~58%) */}
          {slideCount > 0 ? (
            <div className="lg:col-span-7">
              <div ref={stackParallaxRef} className="will-change-transform">
                <div className="rounded-sm border border-border bg-surface-muted/55 p-4 sm:p-6">
                  <LayeredImageCarousel
                    slides={slides}
                    intervalMs={2000}
                    theme="light"
                    variant="compact"
                    ariaLabel={`${data.headline} image highlights`}
                    onActiveChange={handleActiveChange}
                    onActiveClick={(_, index) => setLightboxIndex(index)}
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Container>

      {/* Fullscreen lightbox expansion */}
      <AnimatePresence>
        {lightboxAsset && lightboxIndex !== null ? (
          <motion.div
            key="highlights-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Project highlights lightbox"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface-deep/92 p-4 backdrop-blur-sm sm:p-8"
          >
            <div className="flex w-full max-w-5xl items-center justify-between gap-4 pb-4 text-ink-inverse">
              <span className="font-mono text-xs tracking-[0.12em] text-ink-inverse-muted">
                {String(lightboxIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close lightbox"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/30 bg-surface-deep/50 text-ink-inverse transition-colors hover:bg-ink-inverse hover:text-surface-deep"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div
              onClick={(event) => event.stopPropagation()}
              className="relative flex w-full max-w-5xl items-center justify-center"
            >
              {slideCount > 1 ? (
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Previous highlight image"
                  className="absolute left-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-ink-inverse hover:text-surface-deep sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}

              <motion.img
                key={lightboxAsset.id}
                src={lightboxAsset.url}
                alt={lightboxAsset.alt}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                className="max-h-[75svh] w-auto max-w-full rounded-sm object-contain shadow-md"
              />

              {slideCount > 1 ? (
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Next highlight image"
                  className="absolute right-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-ink-inverse hover:text-surface-deep sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <p className="mt-4 max-w-2xl text-center text-sm text-ink-inverse-muted">
              {lightboxAsset.caption ?? lightboxAsset.alt}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Section>
  );
}
