import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Expand, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ProjectMasterplanPreview } from '@/types';

export interface MasterplanPreviewSectionProps {
  readonly masterplan: ProjectMasterplanPreview;
}

export function MasterplanPreviewSection({ masterplan }: MasterplanPreviewSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  return (
    <Section id="masterplan" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                Masterplan Preview
              </p>
              <Badge tone="neutral">Static Preview · Phase 2</Badge>
            </div>
            <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              {masterplan.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              {masterplan.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-sm border border-border-strong bg-surface px-4 text-xs font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:bg-surface-muted"
            >
              <Expand className="h-4 w-4" aria-hidden="true" />
              <span>Inspect Full View</span>
            </button>

            {masterplan.downloadUrl ? (
              <a
                href={masterplan.downloadUrl}
                download={masterplan.downloadFileName ?? true}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-xs font-medium uppercase tracking-[0.12em] text-ink-inverse transition-colors hover:bg-brand-hover"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{masterplan.downloadLabel ?? 'Download Masterplan'}</span>
              </a>
            ) : null}
          </div>
        </div>

        <figure className="mt-10 overflow-hidden rounded-sm border border-border bg-surface-muted p-2 sm:p-4">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Open full view of static masterplan preview"
            className="block w-full cursor-pointer overflow-hidden rounded-xs focus-visible:outline-offset-4"
          >
            <img
              src={masterplan.image.url}
              alt={masterplan.image.alt}
              width={masterplan.image.width}
              height={masterplan.image.height}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover object-center transition-transform duration-700 hover:scale-[1.015]"
            />
          </button>
        </figure>

        {masterplan.notes && masterplan.notes.length > 0 ? (
          <ul className="mt-5 flex flex-col gap-1.5 text-xs text-ink-muted sm:flex-row sm:flex-wrap sm:gap-x-6">
            {masterplan.notes.map((note, idx) => (
              <li key={idx} className="font-mono text-[11px]">
                • {note}
              </li>
            ))}
          </ul>
        ) : null}
      </Container>

      <AnimatePresence>
        {expanded ? (
          <motion.div
            key="masterplan-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Full view masterplan preview"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setExpanded(false)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface-deep/92 p-4 backdrop-blur-sm sm:p-8"
          >
            <div className="flex w-full max-w-6xl items-center justify-between gap-4 pb-4 text-ink-inverse">
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-inverse-muted">
                {masterplan.title} · Static Preview
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close masterplan preview"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/30 bg-surface-deep/50 text-ink-inverse hover:bg-ink-inverse hover:text-surface-deep"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src={masterplan.image.url}
              alt={masterplan.image.alt}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[82svh] w-auto max-w-full rounded-sm bg-canvas object-contain shadow-md"
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Section>
  );
}
