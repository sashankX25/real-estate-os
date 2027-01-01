import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
} from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { ROUTES } from '@/config/routes';
import { useAutoAdvance } from '@/hooks/useAutoAdvance';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';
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
  readonly eyebrow?: string;
  readonly headline?: string;
}

export function ProjectsSection({
  projects,
  eyebrow = 'Selected Portfolio',
  headline = 'Developments curated for lasting value.',
}: ProjectsSectionProps) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const count = projects.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const mobileStripRef = useRef<HTMLDivElement>(null);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useAutoAdvance({
    count,
    intervalMs: 2000,
    paused: isHovered || isFocused || userPaused,
    onAdvance: goNext,
  });

  if (count === 0) return null;

  const handleDesktopKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  const handlePanelClick = (project: ProjectRecord, index: number) => {
    if (index === activeIndex) {
      navigate(ROUTES.microsite.bySlug(project.slug));
    } else {
      setActiveIndex(index);
    }
  };

  const scrollMobileTo = (index: number) => {
    setActiveIndex(index);
    const strip = mobileStripRef.current;
    const child = strip?.children[index] as HTMLElement | undefined;
    if (child && strip) {
      strip.scrollTo({
        left: child.offsetLeft - 16,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <Section id="projects" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              {eyebrow}
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              {headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-end">
            {projects.some((p) => p.isDemoData) ? (
              <Badge tone="neutral">Illustrative Portfolio</Badge>
            ) : null}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous project"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink transition-colors hover:bg-brand hover:text-ink-inverse"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={
                  reducedMotion
                    ? 'Project rotation paused for reduced motion'
                    : userPaused
                      ? 'Resume project rotation'
                      : 'Pause project rotation'
                }
                aria-pressed={userPaused}
                disabled={reducedMotion}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45"
              >
                {userPaused || reducedMotion ? (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>{reducedMotion ? 'Paused' : 'Play'}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Auto</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next project"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-ink transition-colors hover:bg-brand hover:text-ink-inverse"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop & Tablet: Animated Horizontal Accordion */}
        <div
          role="region"
          aria-label="Interactive project accordion"
          onKeyDown={handleDesktopKeyDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsFocused(false);
            }
          }}
          className="mt-10 hidden h-[500px] w-full gap-2.5 md:flex lg:h-[540px]"
        >
          {projects.map((project, index) => {
            const active = index === activeIndex;
            const status = STATUS_LABEL[project.status];
            const micrositeUrl = ROUTES.microsite.bySlug(project.slug);

            return (
              <div
                key={project.id}
                role="button"
                tabIndex={0}
                aria-expanded={active}
                aria-label={
                  active
                    ? `${project.name} — active project. Click to explore project.`
                    : `Expand ${project.name}`
                }
                onClick={() => handlePanelClick(project, index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    handlePanelClick(project, index);
                  }
                }}
                style={{ flexGrow: active ? 4.8 : 0.72, flexBasis: 0 }}
                className={cn(
                  'group relative min-w-[68px] cursor-pointer overflow-hidden rounded-sm border bg-surface-deep text-ink-inverse focus-visible:outline-offset-2 lg:min-w-[82px]',
                  active ? 'border-brand' : 'border-border-strong/50 hover:border-accent',
                  reducedMotion
                    ? ''
                    : 'transition-[flex-grow,border-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
                )}
              >
                {project.heroMedia ? (
                  <img
                    src={project.heroMedia.url}
                    alt={project.heroMedia.alt}
                    width={project.heroMedia.width}
                    height={project.heroMedia.height}
                    loading="lazy"
                    decoding="async"
                    className={cn(
                      'absolute inset-0 h-full w-full object-cover object-center',
                      reducedMotion ? '' : 'transition-transform duration-700 ease-out',
                      active ? 'scale-100' : 'scale-105 group-hover:scale-110',
                    )}
                  />
                ) : null}

                {/* Architectural scrim for guaranteed contrast */}
                <div
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-0 transition-opacity duration-500',
                    active
                      ? 'bg-gradient-to-t from-surface-deep/92 via-surface-deep/35 to-surface-deep/20'
                      : 'bg-gradient-to-t from-surface-deep/90 via-surface-deep/55 to-surface-deep/45 group-hover:from-surface-deep/85 group-hover:via-surface-deep/40',
                  )}
                />

                {/* Top index */}
                <span className="absolute left-4 top-4 font-mono text-[11px] font-medium tracking-[0.16em] text-accent-soft">
                  {String(index + 1).padStart(2, '0')}
                </span>

                {/* Collapsed vertical label */}
                {!active ? (
                  <div className="absolute inset-x-0 bottom-6 flex flex-col items-center">
                    <span
                      style={{ writingMode: 'vertical-rl' }}
                      className="rotate-180 whitespace-nowrap font-display text-xl font-medium tracking-[0.02em] text-ink-inverse/95 lg:text-2xl"
                    >
                      {project.name}
                    </span>
                  </div>
                ) : null}

                {/* Expanded card content */}
                <AnimatePresence mode="wait">
                  {active ? (
                    <motion.div
                      key={`${project.id}-details`}
                      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
                      transition={{ duration: 0.35, delay: 0.14, ease: MOTION_EASE.editorial }}
                      className="absolute inset-x-0 bottom-0 p-6 lg:p-8"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={status.tone}>{status.label}</Badge>
                        {project.featured ? (
                          <Badge tone="accent">Featured</Badge>
                        ) : null}
                      </div>

                      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-accent-soft">
                        <span>{CATEGORY_LABEL[project.category]}</span>
                        {project.totalAreaDisplay ? <span>{project.totalAreaDisplay}</span> : null}
                      </div>

                      <h3 className="mt-2 font-display text-3xl font-medium leading-[1.08] tracking-[-0.01em] text-ink-inverse lg:text-5xl">
                        {project.name}
                      </h3>

                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-inverse/85">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-soft" aria-hidden="true" />
                        <span>{project.locationLabel}</span>
                      </p>

                      <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-inverse/80">
                        {project.subtitle}
                      </p>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border-inverse pt-4">
                        <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-inverse">
                          {project.startingPriceDisplay ?? 'Details on enquiry'}
                        </span>
                        <Link
                          to={micrositeUrl}
                          onClick={(event) => event.stopPropagation()}
                          className="inline-flex h-10 items-center gap-2 rounded-sm bg-canvas px-4 text-xs font-semibold uppercase tracking-[0.12em] text-brand transition-colors hover:bg-accent-soft"
                        >
                          <span>Explore Project</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Mobile: Native swipe-friendly horizontal snap carousel */}
        <div
          className="mt-8 md:hidden"
          onTouchStart={() => setIsHovered(true)}
          onTouchEnd={() => setIsHovered(false)}
        >
          <div
            ref={mobileStripRef}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {projects.map((project, index) => {
              const status = STATUS_LABEL[project.status];
              const micrositeUrl = ROUTES.microsite.bySlug(project.slug);
              return (
                <article
                  key={project.id}
                  className="relative flex w-[84vw] max-w-[340px] shrink-0 snap-center flex-col overflow-hidden rounded-sm border border-border bg-surface-deep text-ink-inverse"
                >
                  <div className="relative h-[380px] w-full">
                    {project.heroMedia ? (
                      <img
                        src={project.heroMedia.url}
                        alt={project.heroMedia.alt}
                        width={project.heroMedia.width}
                        height={project.heroMedia.height}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-surface-deep/92 via-surface-deep/35 to-surface-deep/20"
                    />
                    <span className="absolute left-4 top-4 font-mono text-[11px] font-medium tracking-[0.16em] text-accent-soft">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="absolute right-4 top-4">
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent-soft">
                        {CATEGORY_LABEL[project.category]}
                      </p>
                      <h3 className="mt-1.5 font-display text-3xl font-medium leading-tight text-ink-inverse">
                        {project.name}
                      </h3>
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink-inverse/85">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-soft" aria-hidden="true" />
                        <span>{project.locationLabel}</span>
                      </p>
                      <Link
                        to={micrositeUrl}
                        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-canvas px-4 text-xs font-semibold uppercase tracking-[0.12em] text-brand"
                      >
                        <span>Explore Project</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            {projects.map((project, idx) => (
              <button
                key={project.id}
                type="button"
                aria-label={`View ${project.name}`}
                onClick={() => scrollMobileTo(idx)}
                className={cn(
                  'h-1.5 cursor-pointer rounded-full transition-all',
                  idx === activeIndex ? 'w-6 bg-brand' : 'w-1.5 bg-border-strong',
                )}
              />
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
