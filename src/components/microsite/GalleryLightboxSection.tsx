import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { MediaAsset } from '@/types';

export interface GalleryLightboxSectionProps {
  readonly gallery: readonly MediaAsset[];
}

export function GalleryLightboxSection({ gallery }: GalleryLightboxSectionProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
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

  if (count === 0) return null;

  const active = selectedIndex !== null ? gallery[selectedIndex] : null;

  return (
    <Section id="gallery" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Gallery
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              Atmosphere, proportion &amp; light.
            </h2>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
            Select any image to inspect
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((asset, index) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Open gallery image ${index + 1}: ${asset.caption ?? asset.alt}`}
              className="group relative block cursor-pointer overflow-hidden rounded-sm border border-border bg-surface-muted text-left focus-visible:outline-offset-4"
            >
              <img
                src={asset.url}
                alt={asset.alt}
                width={asset.width}
                height={asset.height}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-deep/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-ink-inverse/35 bg-surface-deep/55 text-ink-inverse opacity-0 backdrop-blur-xs transition-opacity duration-300 group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              {asset.caption ? (
                <span className="absolute inset-x-0 bottom-0 px-4 py-3 font-mono text-[11px] text-ink-inverse opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  {asset.caption}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </Container>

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
