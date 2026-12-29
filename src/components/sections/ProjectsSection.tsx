import { useEffect, useRef } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { gsap, withScrollMotion } from '@/lib/motion';
import type { ProjectCategory, ProjectRecord, ProjectStatus } from '@/types';

const STATUS_LABEL: Record<ProjectStatus, { readonly label: string; readonly tone: BadgeTone }> = {
  ongoing: { label: 'Ongoing', tone: 'available' },
  ready: { label: 'Ready to Move', tone: 'brand' },
  upcoming: { label: 'Upcoming', tone: 'accent' },
  completed: { label: 'Completed', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'neutral' },
};

const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  'plotted-development': 'Plotted Development',
  villas: 'Villa Enclave',
  apartments: 'Boutique Residences',
  commercial: 'Commercial',
  'mixed-use': 'Mixed Use',
};

export interface ProjectsSectionProps {
  readonly projects: readonly ProjectRecord[];
  readonly onSelectProject: (project: ProjectRecord) => void;
}

export function ProjectsSection({ projects, onSelectProject }: ProjectsSectionProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return withScrollMotion(gridRef.current, () => {
      gsap.from('[data-project-card]', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.1,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: gridRef.current,
          start: 'top 80%',
          once: true,
        },
      });
    });
  }, []);

  return (
    <Section id="projects" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Selected Portfolio
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              Developments curated for lasting value.
            </h2>
          </div>

          <Badge tone="neutral" className="self-start sm:self-end">
            Illustrative Demo Portfolio
          </Badge>
        </div>

        <div
          ref={gridRef}
          className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:gap-x-10 lg:gap-y-14"
        >
          {projects.map((project) => {
            const status = STATUS_LABEL[project.status];
            return (
              <article
                key={project.id}
                data-project-card
                className="group flex flex-col border-b border-border pb-7"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  aria-label={`View project overview for ${project.name}`}
                  className="relative block cursor-pointer overflow-hidden rounded-sm bg-surface-muted text-left focus-visible:outline-offset-4"
                >
                  {project.heroMedia ? (
                    <img
                      src={project.heroMedia.url}
                      alt={project.heroMedia.alt}
                      width={project.heroMedia.width}
                      height={project.heroMedia.height}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  ) : null}
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <Badge tone={status.tone} className="backdrop-blur-xs">
                      {status.label}
                    </Badge>
                  </div>
                </button>

                <div className="mt-5 flex flex-1 flex-col">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                      {CATEGORY_LABEL[project.category]}
                    </span>
                    {project.totalAreaDisplay ? (
                      <span className="font-mono text-[11px] text-ink-muted">
                        {project.totalAreaDisplay}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-2 font-display text-3xl font-medium tracking-[-0.01em] text-ink transition-colors group-hover:text-brand">
                    {project.name}
                  </h3>

                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <span>{project.locationLabel}</span>
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {project.subtitle}
                  </p>

                  <div className="mt-6 flex items-center justify-between gap-4 pt-2">
                    <span className="text-sm font-medium text-ink">
                      {project.startingPriceDisplay ?? 'Details on enquiry'}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:text-accent"
                    >
                      <span>Project Brief</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
