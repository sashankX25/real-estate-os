import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, MapPin, X } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASE } from '@/lib/motion';
import type { FeaturedProjectPopupConfig, ProjectRecord } from '@/types';

export interface FeaturedProjectPopupProps {
  readonly config: FeaturedProjectPopupConfig;
  readonly publishedProjects: readonly ProjectRecord[];
  /** When true (Admin preview), skips delay & frequency storage checks and renders immediately. */
  readonly previewMode?: boolean;
  readonly onPreviewClose?: () => void;
}

const STORAGE_KEY_SESSION = 'meraki_featured_popup_session';
const STORAGE_KEY_DAY = 'meraki_featured_popup_day';

function shouldSuppressForFrequency(config: FeaturedProjectPopupConfig): boolean {
  if (config.frequency === 'every_visit') return false;
  try {
    if (config.frequency === 'once_per_session') {
      return window.sessionStorage.getItem(STORAGE_KEY_SESSION) === config.projectId;
    }
    if (config.frequency === 'once_per_day') {
      const raw = window.localStorage.getItem(STORAGE_KEY_DAY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { projectId?: string; seenAt?: number };
      if (parsed.projectId !== config.projectId) return false;
      return typeof parsed.seenAt === 'number' && Date.now() - parsed.seenAt < 24 * 60 * 60 * 1000;
    }
  } catch {
    return false;
  }
  return false;
}

function recordPopupSeen(config: FeaturedProjectPopupConfig): void {
  try {
    if (config.frequency === 'once_per_session') {
      window.sessionStorage.setItem(STORAGE_KEY_SESSION, config.projectId);
    } else if (config.frequency === 'once_per_day') {
      window.localStorage.setItem(
        STORAGE_KEY_DAY,
        JSON.stringify({ projectId: config.projectId, seenAt: Date.now() }),
      );
    }
  } catch {
    // Storage unavailable (private browsing) — fail gracefully.
  }
}

/**
 * Optional promotional popup shown ONLY on the corporate homepage (`/`).
 * Never renders when disabled or when the selected project is unpublished.
 */
export function FeaturedProjectPopup({
  config,
  publishedProjects,
  previewMode = false,
  onPreviewClose,
}: FeaturedProjectPopupProps) {
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(previewMode);

  const project = publishedProjects.find(
    (p) => p.id === config.projectId && p.published && p.status !== 'archived',
  );

  useEffect(() => {
    if (previewMode) {
      setOpen(true);
      return;
    }
    if (!config.enabled || !project) {
      setOpen(false);
      return;
    }
    if (shouldSuppressForFrequency(config)) {
      return;
    }

    const delayMs = Math.max(0, Math.min(60, Number(config.delaySeconds ?? 4))) * 1000;
    const timer = window.setTimeout(() => {
      setOpen(true);
      recordPopupSeen(config);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [config, project, previewMode]);

  const handleClose = () => {
    setOpen(false);
    onPreviewClose?.();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!project && !previewMode) return null;
  if (!config.enabled && !previewMode) return null;

  const displayImage = config.imageUrl?.trim() || project?.heroMedia?.url || '';
  const displayAlt = config.imageAlt?.trim() || project?.heroMedia?.alt || project?.name || 'Featured project';
  const displayHeadline = config.headline?.trim() || project?.name || 'Featured Development';
  const displayDescription = config.description?.trim() || project?.subtitle || project?.summary || '';
  const ctaLabel = config.ctaLabel?.trim() || 'Explore Project';
  const targetHref = project ? ROUTES.microsite.bySlug(project.slug) : '#projects';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="featured-project-popup"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.24, ease: MOTION_EASE.editorial }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="featured-popup-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B16]/72 p-4 backdrop-blur-[3px] sm:p-6"
          onClick={handleClose}
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.34, ease: MOTION_EASE.editorial }}
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-xl overflow-hidden rounded-sm border border-[#7B5822]/45 bg-[#FAF8F4] text-ink shadow-[0_32px_80px_-24px_rgba(15,27,22,0.65)]"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close featured project popup"
              className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#FAF8F4]/40 bg-[#101D18]/65 text-[#FAF8F4] backdrop-blur-xs transition-colors hover:bg-[#FAF8F4] hover:text-[#1A3128]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {displayImage ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#1A3128]">
                <img
                  src={displayImage}
                  alt={displayAlt}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#101D18]/70 via-transparent to-transparent"
                />
                <span className="absolute bottom-3 left-4 rounded-xs bg-[#FAF8F4]/94 px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#1A3128]">
                  Featured Development
                </span>
              </div>
            ) : null}

            <div className="p-6 sm:p-7">
              {project?.locationLabel ? (
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B5822]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{project.locationLabel}</span>
                </p>
              ) : null}

              <h2
                id="featured-popup-title"
                className="mt-2 font-display text-3xl font-medium leading-[1.1] text-ink sm:text-[34px]"
              >
                {displayHeadline}
              </h2>

              {displayDescription ? (
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary line-clamp-3">
                  {displayDescription}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DDD0] pt-5">
                {previewMode ? (
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-sm bg-[#1A3128] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] transition-colors hover:bg-[#7B5822]"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    to={targetHref}
                    onClick={handleClose}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-[#1A3128] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] transition-colors hover:bg-[#7B5822]"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleClose}
                  className="cursor-pointer px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-muted transition-colors hover:text-ink"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
