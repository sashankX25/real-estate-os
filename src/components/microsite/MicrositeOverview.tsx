import { useEffect, useRef } from 'react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { gsap, withScrollMotion } from '@/lib/motion';
import type { ProjectRecord } from '@/types';

export interface MicrositeOverviewProps {
  readonly project: ProjectRecord;
}

export function MicrositeOverview({ project }: MicrositeOverviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const paragraphs =
    project.overviewParagraphs && project.overviewParagraphs.length > 0
      ? project.overviewParagraphs
      : [project.summary];

  useEffect(() => {
    return withScrollMotion(ref.current, () => {
      gsap.from('[data-ms-overview]', {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: ref.current,
          start: 'top 80%',
          once: true,
        },
      });
    });
  }, []);

  return (
    <Section id="overview" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div ref={ref} className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <p
              data-ms-overview
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent"
            >
              Project Overview
            </p>
            <h2
              data-ms-overview
              className="mt-4 font-display text-4xl font-medium leading-[1.1] tracking-[-0.015em] text-ink sm:text-5xl"
            >
              {project.subtitle}
            </h2>
            <div className="mt-6 space-y-4">
              {paragraphs.map((text, index) => (
                <p
                  key={index}
                  data-ms-overview
                  className="text-base leading-relaxed text-ink-secondary"
                >
                  {text}
                </p>
              ))}
            </div>
          </div>

          <div data-ms-overview className="lg:col-span-5">
            {project.highlights.length > 0 ? (
              <dl className="divide-y divide-border border-y border-border">
                {project.highlights.map((item) => (
                  <div key={item.id} className="flex items-baseline justify-between gap-4 py-4">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        {item.label}
                      </dt>
                      {item.note ? (
                        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted/80">
                          {item.note}
                        </p>
                      ) : null}
                    </div>
                    <dd className="text-right font-display text-2xl font-medium text-ink">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {project.registrations.length > 0 ? (
              <div className="mt-6 space-y-3 rounded-sm border border-border bg-surface-muted/70 p-4">
                {project.registrations.map((reg) => (
                  <div
                    key={`${reg.label}-${reg.reraNumber}`}
                    className="space-y-0.5 font-mono text-[11px] leading-relaxed text-ink-secondary"
                  >
                    <p>
                      <span className="font-semibold text-ink">{reg.label}:</span>{' '}
                      {reg.reraNumber || reg.applicabilityStatus?.replace(/_/g, ' ') || '—'}
                    </p>
                    {reg.jurisdiction?.trim() ? (
                      <p className="text-[10.5px] text-ink-muted">Jurisdiction: {reg.jurisdiction}</p>
                    ) : null}
                    {reg.promoterName?.trim() ? (
                      <p className="text-[10.5px] text-ink-muted">Promoter: {reg.promoterName}</p>
                    ) : null}
                    {reg.authorityUrl?.trim() ? (
                      <a
                        href={reg.authorityUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-block text-[10.5px] text-accent underline underline-offset-2 hover:text-ink"
                      >
                        Verify on Official RERA Portal
                      </a>
                    ) : null}
                  </div>
                ))}
                <p className="border-t border-border pt-2 text-[11px] text-ink-muted">
                  Please verify official project details and filings with the relevant RERA authority.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
