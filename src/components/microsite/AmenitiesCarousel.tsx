import { useCallback, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { ProjectAmenity } from '@/types';

export interface AmenitiesCarouselProps {
  readonly amenities: readonly ProjectAmenity[];
  readonly isDemoData?: boolean;
}

export function AmenitiesCarousel({ amenities, isDemoData }: AmenitiesCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const reducedMotion = useReducedMotion();
  const count = amenities.length;

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  if (count === 0) return null;

  const active = amenities[activeIndex];
  const canNavigate = count > 1;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!canNavigate) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  };

  return (
    <Section id="amenities" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-roledescription="carousel"
          aria-label="Project amenities"
          className="focus-visible:rounded-sm focus-visible:outline-offset-8"
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                Amenities &amp; Shared Spaces
              </p>
              <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
                Composed for unhurried daily rituals.
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tracking-[0.1em] text-ink-muted" aria-live="polite">
                {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
              {canNavigate ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous amenity"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink transition-colors hover:border-brand hover:bg-brand hover:text-ink-inverse"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next amenity"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink transition-colors hover:border-brand hover:bg-brand hover:text-ink-inverse"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-border bg-surface-muted">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={reducedMotion ? false : { opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.35, ease: MOTION_EASE.editorial }}
                    className="h-full w-full"
                  >
                    {active.media ? (
                      <img
                        src={active.media.url}
                        alt={active.media.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-ink-muted">
                        {active.name}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{active.category}</Badge>
                    {isDemoData ? <Badge tone="neutral">Demo Amenity</Badge> : null}
                  </div>
                  <h3 className="mt-4 font-display text-3xl font-medium text-ink sm:text-4xl">
                    {active.name}
                  </h3>
                  {active.description ? (
                    <p className="mt-4 text-base leading-relaxed text-ink-secondary">
                      {active.description}
                    </p>
                  ) : null}
                </motion.div>
              </AnimatePresence>

              {canNavigate ? (
                <div
                  role="tablist"
                  aria-label="Select amenity"
                  className="mt-8 flex flex-wrap gap-2 border-t border-border pt-6"
                >
                  {amenities.map((amenity, idx) => {
                    const selected = idx === activeIndex;
                    return (
                      <button
                        key={amenity.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveIndex(idx)}
                        className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs transition-colors ${
                          selected
                            ? 'border-brand bg-brand text-ink-inverse'
                            : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {amenity.name}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
