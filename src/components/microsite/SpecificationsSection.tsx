import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { Surface } from '@/components/ui/Surface';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ProjectSpecification } from '@/types';

const LAYER_LABEL: Record<ProjectSpecification['layer'], string> = {
  surface: 'Surface',
  underground: 'Underground',
  utilities: 'Utilities',
  structural: 'Structural',
};

export interface SpecificationsSectionProps {
  readonly specifications: readonly ProjectSpecification[];
}

export function SpecificationsSection({ specifications }: SpecificationsSectionProps) {
  const reducedMotion = useReducedMotion();
  const layers = useMemo(() => {
    const present = Array.from(new Set(specifications.map((s) => s.layer)));
    return present;
  }, [specifications]);

  const [selectedLayer, setSelectedLayer] = useState<'all' | ProjectSpecification['layer']>('all');

  if (specifications.length === 0) return null;

  const visibleSpecs =
    selectedLayer === 'all'
      ? specifications
      : specifications.filter((spec) => spec.layer === selectedLayer);

  return (
    <Section
      id="specifications"
      tone="muted"
      spacing="spacious"
      className="scroll-mt-16 border-y border-border"
    >
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Specifications
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              Engineering clarity across every layer.
            </h2>
          </div>

          {layers.length > 1 ? (
            <div
              role="tablist"
              aria-label="Specification categories"
              className="flex shrink-0 flex-wrap gap-1 rounded-sm border border-border bg-surface p-1 lg:flex-nowrap"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedLayer === 'all'}
                onClick={() => setSelectedLayer('all')}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-xs px-3 py-2 text-xs font-medium uppercase tracking-[0.09em] transition-colors ${
                  selectedLayer === 'all'
                    ? 'text-[var(--re-cta-ink)]'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {selectedLayer === 'all' ? (
                  <motion.span
                    layoutId={reducedMotion ? undefined : 'spec-tab-pill'}
                    className="absolute inset-0 rounded-xs bg-[var(--re-cta-bg)]"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  />
                ) : null}
                <span className="relative z-10">All</span>
              </button>

              {layers.map((layer) => {
                const active = selectedLayer === layer;
                return (
                  <button
                    key={layer}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedLayer(layer)}
                    className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-xs px-3 py-2 text-xs font-medium uppercase tracking-[0.09em] transition-colors ${
                      active ? 'text-[var(--re-cta-ink)]' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'spec-tab-pill'}
                        className="absolute inset-0 rounded-xs bg-[var(--re-cta-bg)]"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      />
                    ) : null}
                    <span className="relative z-10">{LAYER_LABEL[layer]}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleSpecs.map((spec, index) => (
            <Surface key={spec.id} variant="default" className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                    {LAYER_LABEL[spec.layer]}
                  </span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-3 font-sans text-base font-semibold text-ink">{spec.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{spec.summary}</p>
              </div>
            </Surface>
          ))}
        </div>
      </Container>
    </Section>
  );
}
