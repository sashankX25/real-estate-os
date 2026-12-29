import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, MapPin, X } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { ProjectRecord, ProjectStatus } from '@/types';

const STATUS_META: Record<ProjectStatus, { readonly label: string; readonly tone: BadgeTone }> = {
  ongoing: { label: 'Ongoing', tone: 'available' },
  ready: { label: 'Ready to Move', tone: 'brand' },
  upcoming: { label: 'Upcoming', tone: 'accent' },
  completed: { label: 'Completed', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'neutral' },
};

export interface ProjectPreviewModalProps {
  readonly project: ProjectRecord | null;
  readonly onClose: () => void;
  readonly onEnquire: (project: ProjectRecord) => void;
}

export function ProjectPreviewModal({ project, onClose, onEnquire }: ProjectPreviewModalProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project ? (
        <motion.div
          key="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-preview-title"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/65 p-4 backdrop-blur-xs sm:p-6"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[90svh] w-full max-w-2xl flex-col overflow-hidden rounded-md border border-border bg-canvas shadow-md"
          >
            {project.heroMedia ? (
              <div className="relative h-52 w-full shrink-0 overflow-hidden bg-surface-muted sm:h-64">
                <img
                  src={project.heroMedia.url}
                  alt={project.heroMedia.alt}
                  width={project.heroMedia.width}
                  height={project.heroMedia.height}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close project overview"
                  className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/30 bg-surface-deep/65 text-ink-inverse backdrop-blur-sm transition-colors hover:bg-surface-deep"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            <div className="overflow-y-auto p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={STATUS_META[project.status].tone}>
                  {STATUS_META[project.status].label}
                </Badge>
                {project.isDemoData ? <Badge tone="neutral">Demo Project</Badge> : null}
              </div>

              <h3
                id="project-preview-title"
                className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl"
              >
                {project.name}
              </h3>

              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-ink-muted">
                <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>{project.locationLabel}</span>
              </p>

              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                {project.summary}
              </p>

              {project.highlights.length > 0 ? (
                <dl className="mt-5 grid grid-cols-1 gap-4 border-y border-border py-4 sm:grid-cols-3">
                  {project.highlights.map((item) => (
                    <div key={item.id}>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        {item.label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-ink">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {project.registrations.length > 0 ? (
                <p className="mt-4 font-mono text-[11px] text-ink-muted">
                  {project.registrations[0].label}: {project.registrations[0].reraNumber} — Demo
                  placeholder, not a real registration.
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col gap-3 border-t border-border bg-surface-muted/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-xs text-ink-muted">
                Dedicated project microsite arrives in Phase 2.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" size="md" onClick={onClose}>
                  Close
                </Button>
                <Button variant="primary" size="md" onClick={() => onEnquire(project)}>
                  <span>Enquire Now</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
