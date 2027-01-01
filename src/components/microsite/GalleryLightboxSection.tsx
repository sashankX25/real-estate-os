import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { LayeredImageCarousel } from '@/components/ui/LayeredImageCarousel';
import { Section } from '@/components/ui/Section';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { MediaAsset } from '@/types';

export interface GalleryLightboxSectionProps {
  readonly gallery: readonly MediaAsset[];
  readonly showStack?: boolean;
}

/**
 * Visual Story & Gallery featuring a horizontal expanding/collapsing Editorial Sequence rail.
 * IMPORTANT: Never traps vertical page scrolling (no GSAP pin, no wheel interception, no scroll lock).
 */
export function GalleryLightboxSection({
  gallery,
  showStack: enableStack = true,
}: GalleryLightboxSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const reducedMotion = useReducedMotion();
  const count = gallery.length;

  const safeActive = count > 0 ? Math.min(activeIndex, count - 1) : 0;

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const showPrevLightbox = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + count) % count));
  }, [count]);
  const showNextLightbox = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % count));
  }, [count]);

  // Smoothly scroll ONLY the horizontal rail (never window/vertical page scroll).
  const alignCardInRail = useCallback(
    (index: number) => {
      const rail = railRef.current;
      const card = cardRefs.current[index];
      if (!rail || !card) return;
      const targetLeft = Math.max(0, card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2);
      rail.scrollTo({
        left: targetLeft,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion],
  );

  const selectCard = useCallback(
    (index: number) => {
      if (count === 0) return;
      const next = ((index % count) + count) % count;
      setActiveIndex(next);
      // Wait one frame for expanded width transition layout before centering inside horizontal rail.
      window.requestAnimationFrame(() => alignCardInRail(next));
    },
    [count, alignCardInRail],
  );

  const scrollRailBy = (direction: -1 | 1) => {
    selectCard(safeActive + direction);
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      else if (event.key === 'ArrowLeft') showPrevLightbox();
      else if (event.key === 'ArrowRight') showNextLightbox();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showPrevLightbox, showNextLightbox]);

  if (count === 0) return null;

  const activeLightbox = lightboxIndex !== null ? gallery[lightboxIndex] : null;
  const showStack = enableStack && count >= 3;

  const handleRailKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectCard(safeActive + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectCard(safeActive - 1);
    }
  };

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
            <span>Select any plate to expand</span>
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
              onActiveClick={(_, index) => setLightboxIndex(index)}
            />
          </div>
        ) : null}
      </Container>

      {/* Non-scroll-jacking horizontal expanding/collapsing Editorial Sequence rail */}
      <div className="mt-12">
        <Container>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                Editorial Sequence · {String(count).padStart(2, '0')} Plates
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                {String(safeActive + 1).padStart(2, '0')} / {String(count).padStart(2, '0')} · Click any plate or swipe horizontally
              </p>
            </div>

            {count > 1 ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollRailBy(-1)}
                  aria-label="Previous editorial plate"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink transition-colors hover:bg-brand hover:text-ink-inverse"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRailBy(1)}
                  aria-label="Next editorial plate"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink transition-colors hover:bg-brand hover:text-ink-inverse"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </Container>

        <div className="px-5 sm:px-8 lg:px-10">
          <div
            ref={railRef}
            role="listbox"
            tabIndex={0}
            aria-label="Editorial sequence horizontal expanding gallery"
            onKeyDown={handleRailKeyDown}
            className="flex h-[320px] items-stretch gap-3 overflow-x-auto pb-3 sm:h-[380px] sm:gap-4 lg:h-[430px] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7B5822] [-ms-overflow-style:none] [scrollbar-width:thin]"
          >
            {gallery.map((asset, index) => {
              const isExpanded = index === safeActive;

              return (
                <div
                  key={asset.id}
                  ref={(el) => {
                    cardRefs.current[index] = el;
                  }}
                  role="option"
                  aria-selected={isExpanded}
                  tabIndex={0}
                  data-editorial-card
                  data-editorial-index={index}
                  data-expanded={isExpanded ? 'true' : 'false'}
                  onClick={() => selectCard(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      selectCard(index);
                    }
                  }}
                  style={{
                    transition: reducedMotion
                      ? 'none'
                      : 'width 520ms cubic-bezier(0.22, 1, 0.36, 1), border-color 300ms ease, box-shadow 400ms ease',
                  }}
                  className={`group relative shrink-0 cursor-pointer overflow-hidden rounded-sm border bg-surface-muted text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B5822] ${
                    isExpanded
                      ? 'w-[78vw] max-w-[680px] border-[#7B5822]/75 shadow-[0_18px_40px_-22px_rgba(15,27,22,0.5)] sm:w-[540px] lg:w-[640px]'
                      : 'w-[96px] border-border hover:border-[#7B5822]/55 sm:w-[126px] lg:w-[148px]'
                  }`}
                >
                  <img
                    src={asset.url}
                    alt={asset.alt}
                    width={asset.width}
                    height={asset.height}
                    loading="lazy"
                    decoding="async"
                    style={{
                      transform: isExpanded ? 'scale(1.02)' : 'scale(1)',
                      transition: reducedMotion
                        ? 'none'
                        : 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="h-full w-full object-cover object-center"
                  />

                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                      isExpanded
                        ? 'bg-gradient-to-t from-surface-deep/85 via-surface-deep/18 to-transparent'
                        : 'bg-gradient-to-t from-surface-deep/82 via-surface-deep/32 to-surface-deep/24 group-hover:via-surface-deep/20'
                    }`}
                  />

                  {/* Active left bronze hairline */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[#C89B5B] transition-opacity duration-300 ${
                      isExpanded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Sequence number badge */}
                  <span className="pointer-events-none absolute left-3 top-3 rounded-xs bg-surface-deep/70 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums tracking-[0.12em] text-ink-inverse backdrop-blur-xs">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  {/* Fullscreen lightbox trigger (explicit button ONLY on expanded card so clicking collapsed cards simply expands them) */}
                  {isExpanded ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setLightboxIndex(index);
                      }}
                      aria-label={`View full size: ${asset.caption ?? asset.alt}`}
                      className="absolute right-3 top-3 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/40 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-canvas hover:text-brand"
                    >
                      <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}

                  {/* Expanded caption */}
                  {isExpanded && (asset.caption || asset.alt) ? (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-5">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#F0D5A0]">
                        Plate {String(index + 1).padStart(2, '0')}
                      </p>
                      <p className="mt-1 font-display text-xl font-medium leading-snug text-ink-inverse sm:text-2xl line-clamp-2">
                        {asset.caption || asset.alt}
                      </p>
                    </div>
                  ) : null}

                  {/* Compact vertical caption hint on collapsed cards */}
                  {!isExpanded && asset.caption ? (
                    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-2">
                      <span className="truncate font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink-inverse/80">
                        {asset.caption}
                      </span>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lightbox modal */}
      <AnimatePresence>
        {activeLightbox && lightboxIndex !== null ? (
          <motion.div
            key="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Gallery lightbox"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface-deep/92 p-4 backdrop-blur-sm sm:p-8"
          >
            <div className="flex w-full max-w-5xl items-center justify-between gap-4 pb-4 text-ink-inverse">
              <span className="font-mono text-xs tracking-[0.12em] text-ink-inverse-muted">
                {String(lightboxIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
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
              {count > 1 ? (
                <button
                  type="button"
                  onClick={showPrevLightbox}
                  aria-label="Previous image"
                  className="absolute left-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-ink-inverse hover:text-surface-deep sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}

              <motion.img
                key={activeLightbox.id}
                src={activeLightbox.url}
                alt={activeLightbox.alt}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                className="max-h-[75svh] w-auto max-w-full rounded-sm object-contain shadow-md"
              />

              {count > 1 ? (
                <button
                  type="button"
                  onClick={showNextLightbox}
                  aria-label="Next image"
                  className="absolute right-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/65 text-ink-inverse backdrop-blur-xs transition-colors hover:bg-ink-inverse hover:text-surface-deep sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <p className="mt-4 max-w-2xl text-center text-sm text-ink-inverse-muted">
              {activeLightbox.caption ?? activeLightbox.alt}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Section>
  );
}
