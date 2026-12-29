import { useMemo, useState } from 'react';
import { Clock, Compass, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { Surface } from '@/components/ui/Surface';
import type { LandmarkCategory, ProjectLocationInfo } from '@/types';

const CATEGORY_LABEL: Record<LandmarkCategory, string> = {
  connectivity: 'Connectivity',
  employment: 'Employment',
  education: 'Education',
  healthcare: 'Healthcare',
  retail: 'Retail',
  'growth-driver': 'Growth Drivers',
};

export interface LocationConnectivitySectionProps {
  readonly location: ProjectLocationInfo;
  readonly isDemoData?: boolean;
}

export function LocationConnectivitySection({
  location,
  isDemoData,
}: LocationConnectivitySectionProps) {
  const categories = useMemo(
    () => Array.from(new Set(location.landmarks.map((l) => l.category))),
    [location.landmarks],
  );
  const [selectedCategory, setSelectedCategory] = useState<'all' | LandmarkCategory>('all');

  const visibleLandmarks =
    selectedCategory === 'all'
      ? location.landmarks
      : location.landmarks.filter((l) => l.category === selectedCategory);

  return (
    <Section
      id="location"
      tone="muted"
      spacing="spacious"
      className="scroll-mt-16 border-y border-border"
    >
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Location &amp; Connectivity
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              Positioned along emerging corridors.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              {location.corridorSummary}
            </p>

            {/* Future interactive map mount slot — zero paid APIs or fake coordinates */}
            <Surface variant="elevated" className="mt-8 border-dashed border-border-strong p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-brand-soft text-brand">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge tone="accent">Map Ready · Phase 3</Badge>
              </div>
              <h3 className="mt-4 font-sans text-sm font-semibold text-ink">
                Interactive Location Map Reserved
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                {location.mapPlaceholderNote}
              </p>
              <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 font-mono text-[11px] text-ink-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>{location.addressLine}</span>
              </p>
            </Surface>
          </div>

          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Landmark categories">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedCategory === 'all'
                      ? 'border-brand bg-brand text-ink-inverse'
                      : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
                  }`}
                >
                  All ({location.landmarks.length})
                </button>
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-brand bg-brand text-ink-inverse'
                          : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {CATEGORY_LABEL[cat]}
                    </button>
                  );
                })}
              </div>

              {isDemoData ? <Badge tone="neutral">Demo Estimates</Badge> : null}
            </div>

            <ul className="mt-6 divide-y divide-border rounded-md border border-border bg-surface">
              {visibleLandmarks.map((landmark) => (
                <li
                  key={landmark.id}
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-sans text-sm font-medium text-ink">{landmark.name}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                      {CATEGORY_LABEL[landmark.category]}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 font-mono text-xs text-ink-secondary">
                    {typeof landmark.distanceKm === 'number' ? (
                      <span>{landmark.distanceKm.toFixed(1)} km</span>
                    ) : null}
                    {typeof landmark.driveTimeMinutes === 'number' ? (
                      <span className="inline-flex items-center gap-1 rounded-xs bg-surface-muted px-2 py-1 text-brand">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {landmark.driveTimeMinutes} min
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </Section>
  );
}
