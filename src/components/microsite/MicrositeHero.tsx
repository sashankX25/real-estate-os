import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, MapPin } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { gsap, MOTION_EASE, withScrollMotion } from '@/lib/motion';
import type { ProjectRecord, ProjectStatus } from '@/types';

const STATUS_META: Record<ProjectStatus, { readonly label: string; readonly tone: BadgeTone }> = {
  ongoing: { label: 'Ongoing', tone: 'available' },
  ready: { label: 'Ready to Move', tone: 'brand' },
  upcoming: { label: 'Upcoming', tone: 'accent' },
  completed: { label: 'Completed', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'neutral' },
};

export interface MicrositeHeroProps {
  readonly project: ProjectRecord;
}

export function MicrositeHero({ project }: MicrositeHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const reducedMotion = useReducedMotion();
  const status = STATUS_META[project.status];

  useEffect(() => {
    return withScrollMotion(sectionRef.current, () => {
      if (!bgRef.current) return;
      gsap.fromTo(
        bgRef.current,
        { scale: 1.05, yPercent: 0 },
        {
          scale: 1.11,
          yPercent: 9,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    });
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label={`${project.name} overview hero`}
      className="relative flex min-h-svh w-full items-end overflow-hidden bg-surface-deep text-ink-inverse"
    >
      {project.heroMedia ? (
        <img
          ref={bgRef}
          src={project.heroMedia.url}
          alt={project.heroMedia.alt}
          width={project.heroMedia.width}
          height={project.heroMedia.height}
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
        />
      ) : null}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-surface-deep/90 via-surface-deep/45 to-surface-deep/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-surface-deep/70 via-surface-deep/20 to-transparent"
      />

      <Container className="relative z-10 pb-16 pt-32 sm:pb-20 lg:pb-24">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: MOTION_EASE.editorial }}
              className="flex flex-wrap items-center gap-2.5"
            >
              <Badge tone={status.tone}>{status.label}</Badge>
              {project.isDemoData ? (
                <Badge
                  tone="neutral"
                  className="border-ink-inverse/35 bg-surface-deep/55 text-ink-inverse/90 backdrop-blur-xs"
                >
                  Fictional Demo Project
                </Badge>
              ) : null}
            </motion.div>

            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08, ease: MOTION_EASE.editorial }}
              className="mt-5 font-display text-[2.75rem] font-medium leading-[1.03] tracking-[-0.02em] text-ink-inverse sm:text-6xl lg:text-[4.6rem]"
            >
              {project.name}
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: MOTION_EASE.editorial }}
              className="mt-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-accent-soft"
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{project.locationLabel}</span>
            </motion.p>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.2, ease: MOTION_EASE.editorial }}
              className="mt-5 max-w-xl text-base leading-relaxed text-ink-inverse/85 sm:text-lg"
            >
              {project.subtitle}
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.26, ease: MOTION_EASE.editorial }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <a
                href="#enquire"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-canvas px-6 text-xs font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:bg-accent-soft"
              >
                <span>Enquire Now</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#overview"
                className="inline-flex h-12 items-center justify-center rounded-sm border border-ink-inverse/45 bg-surface-deep/25 px-6 text-xs font-medium uppercase tracking-[0.14em] text-ink-inverse backdrop-blur-xs transition-colors hover:border-ink-inverse hover:bg-ink-inverse/10"
              >
                Explore Details
              </a>
            </motion.div>
          </div>

          <div className="flex flex-col items-start gap-4 lg:items-end">
            {project.startingPriceDisplay ? (
              <div className="rounded-sm border border-ink-inverse/20 bg-surface-deep/55 px-5 py-3.5 backdrop-blur-md">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-inverse/70">
                  Indicative Pricing
                </p>
                <p className="mt-1 font-display text-2xl font-medium text-ink-inverse">
                  {project.startingPriceDisplay}
                </p>
              </div>
            ) : null}

            <a
              href="#overview"
              className="group inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-inverse/80 transition-colors hover:text-ink-inverse"
            >
              <span>Scroll</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-inverse/35 transition-colors group-hover:border-ink-inverse">
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}
