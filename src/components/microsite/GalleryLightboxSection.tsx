import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { LayeredImageCarousel } from '@/components/ui/LayeredImageCarousel';
import { Section } from '@/components/ui/Section';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { gsap, initMotionEngine, MOTION_EASE } from '@/lib/motion';
import type { MediaAsset } from '@/types';

export interface GalleryLightboxSectionProps {
  readonly gallery: readonly MediaAsset[];
  readonly showStack?: boolean;
}

export function GalleryLightboxSection({
  gallery,
  showStack: enableStack = true,
}: GalleryLightboxSectionProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const pinSectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const count = gallery.length;

  const close = useCallback(() => setSelectedIndex(null), []);
  const showPrev = useCallback(() => {
    setSelectedIndex((prev) => (prev === null ? null : (prev - 1 + count) % count));
  }, [count]);
  const showNext = useCallback(() => {
    setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % count));
  }, [count]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      else if (event.key === 'ArrowLeft') showPrev();
      else if (event.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedIndex, close, showPrev, showNext]);

  // Desktop horizontal scroll-driven storytelling sequence using GSAP ScrollTrigger.
  useEffect(() => {
    if (count < 2 || reducedMotion || !pinSectionRef.current || !trackRef.current) return;
    initMotionEngine();

    const mm = gsap.matchMedia();
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const track = trackRef.current;
      const wrapper = pinSectionRef.current;
      if (!track || !wrapper) return;

      const getScrollDistance = () => Math.max(0, track.scrollWidth - wrapper.clientWidth + 48);

      const tween = gsap.to(track, {
        x: () => -getScrollDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: wrapper,
          start: 'top 96px',
          end: () => `+=${Math.max(getScrollDistance(), 360)}`,
          pin: true,
          scrub: 0.7,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });

      gsap.from(track.querySelectorAll('[data-gallery-panel]'), {
        scale: 0.94,
        opacity: 0.75,
        duration: 0.6,
        stagger: 0.08,
        clearProps: 'opacity',
        scrollTrigger: {
          trigger: wrapper,
          start: 'top 80%',
          once: true,
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => mm.revert();
  }, [count, reducedMotion]);

  if (count === 0) return null;

  const active = selectedIndex !== null ? gallery[selectedIndex] : null;
  const showStack = enableStack && count >= 3;

  return (
    <Section id="gallery" tone="canvas" spacing="spacious" className="scroll-mt-16 overflow-x-clip">
      <Container>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Visual Story &amp; Gallery
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              Atmosphere, proportion &amp; light.
            </h2>
          </div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
            <span>Select any frame to expand</span>
            <ArrowRight className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          </p>
        </div>

        {/* Layered interactive image stack */}
        {showStack ? (
          <div className="mt-10 border-b border-border pb-14">
            <LayeredImageCarousel
              slides={gallery}
              intervalMs={2000}
              theme="light"
              ariaLabel="Project layered architectural image stack"
              onActiveClick={(_, index) => setSelectedIndex(index)}
            />
          </div>
        ) : null}
      </Container>

      {/* Scroll-driven horizontal filmstrip (desktop) / native swipe strip (mobile) */}
      <div ref={pinSectionRef} className="mt-12 overflow-hidden">
        <Container>
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              Editorial Sequence · {String(count).padStart(2, '0')} Plates
            </p>
            <p className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-accent md:block">
              Scroll to glide through sequence
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent md:hidden">
              Swipe to explore
            </p>
          </div>
        </Container>

        <div className="px-5 sm:px-8 lg:px-10">
          <div
            ref={trackRef}
            className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 md:w-max md:overflow-visible md:snap-none md:gap-7 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {gallery.map((asset, index) => {
              const isWide = index % 2 === 0;
              return (
                <button
                  key={asset.id}
                  type="button"
                  data-gallery-panel
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Open gallery image ${index + 1}: ${asset.caption ?? asset.alt}`}
                  className={`group relative block shrink-0 snap-center cursor-pointer overflow-hidden rounded-sm border border-border bg-surface-muted text-left focus-visible:outline-offset-4 ${
                    isWide
                      ? 'w-[84vw] max-w-[460px] md:w-[58vw] md:max-w-[760px]'
                      : 'w-[76vw] max-w-[380px] md:w-[44vw] md:max-w-[540px]'
                  }`}
                >
                  <div className={isWide ? 'aspect-[16/10]' : 'aspect-[4/3]'}>
                    <img
                      src={asset.url}
                      alt={asset.alt}
                      width={asset.width}
                      height={asset.height}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-surface-deep/75 via-transparent to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <span className="absolute left-4 top-4 rounded-xs bg-surface-deep/65 px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-ink-inverse backdrop-blur-xs">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/60 text-ink-inverse backdrop-blur-xs transition-colors group-hover:bg-canvas group-hover:text-brand">
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  {asset.caption ? (
                    <span className="absolute inset-x-0 bottom-0 px-5 py-4 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-inverse">
                      {asset.caption}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lightbox modal */}
      <AnimatePresence>
        {active && selectedIndex !== null ? (
          <motion.div
            key="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Gallery lightbox"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface-deep/92 p-4 backdrop-blur-sm sm:p-8"
          >
            <div className="flex w-full max-w-5xl items-center justify-between gap-4 pb-4 text-ink-inverse">
              <span className="font-mono text-xs tracking-[0.12em] text-ink-inverse-muted">
                {String(selectedIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={close}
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
              {count > 1 ? (
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Previous image"
                  className="absolute left-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-ink-inverse hover:text-surface-deep sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}

              <motion.img
                key={active.id}
                src={active.url}
                alt={active.alt}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                className="max-h-[75svh] w-auto max-w-full rounded-sm object-contain shadow-md"
              />

              {count > 1 ? (
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Next image"
                  className="absolute right-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-ink-inverse hover:text-surface-deep sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <p className="mt-4 max-w-2xl text-center text-sm text-ink-inverse-muted">
              {active.caption ?? active.alt}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Section>
  );
}
