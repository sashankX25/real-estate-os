import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Database, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Container, Divider, Section, Surface } from '@/components/ui';
import { appEnv, siteMeta } from '@/config';
import { ARCHITECTURE_CHECKLIST, FOUNDATION_SWATCHES, PLOT_STATUS_TOKENS } from '@/data';
import { useDocumentMeta, useReducedMotion } from '@/hooks';
import { getSupabaseReadiness, gsap, MOTION_EASE, withScrollMotion } from '@/lib';

export function HealthHomePage() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLDivElement>(null);
  const supabaseStatus = getSupabaseReadiness();

  useDocumentMeta({
    title: `${siteMeta.name} — Phase 0 Foundation`,
    description: siteMeta.tagline,
  });

  useEffect(() => {
    return withScrollMotion(sectionRef.current, () => {
      gsap.from('[data-reveal="card"]', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.06,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 88%',
          once: true,
        },
      });
    });
  }, []);

  const runtimeChecks = [
    {
      label: 'Application Status',
      value: 'Operational',
      meta: `${siteMeta.phase} · v${siteMeta.version}`,
      icon: ShieldCheck,
      tone: 'available' as const,
    },
    {
      label: 'Data Source',
      value: supabaseStatus.configured ? 'Configured (Inactive)' : 'Local Demo Mode',
      meta: supabaseStatus.configured ? 'Adapter deferred to Phase 4' : 'No live backend connected',
      icon: Database,
      tone: 'accent' as const,
    },
    {
      label: 'Environment',
      value: appEnv.appEnv.toUpperCase(),
      meta: 'Vite + strict TypeScript',
      icon: Layers,
      tone: 'brand' as const,
    },
    {
      label: 'Motion Preference',
      value: reducedMotion ? 'Reduced' : 'Standard',
      meta: 'GSAP + Framer Motion synced',
      icon: Sparkles,
      tone: 'neutral' as const,
    },
  ];

  return (
    <div ref={sectionRef}>
      {/* Compact editorial foundation header */}
      <Section tone="canvas" spacing="spacious" className="border-b border-border">
        <Container width="default">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: MOTION_EASE.editorial }}
            className="max-w-3xl"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              {siteMeta.phase} · System Health Check
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl lg:text-6xl">
              Platform foundation verified and ready for Phase 1.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              {siteMeta.tagline} Corporate pages, project microsites, CMS workflows, and the
              interactive SVG masterplan are intentionally deferred beyond Phase 0.
            </p>
          </motion.div>

          {/* Runtime status strip */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {runtimeChecks.map((item) => {
              const Icon = item.icon;
              return (
                <Surface key={item.label} variant="elevated" className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                      {item.label}
                    </span>
                    <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={item.tone}>{item.value}</Badge>
                  </div>
                  <p className="font-mono text-[11px] text-ink-muted">{item.meta}</p>
                </Surface>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Architecture readiness checklist */}
      <Section tone="muted" spacing="default" className="border-b border-border">
        <Container>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl font-medium tracking-[-0.01em] text-ink">
                Foundation Checklist
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Core scaffolding verified locally. Status entries reflect Phase 0 demo metadata.
              </p>
            </div>
            <Badge tone="neutral">Demo Metadata</Badge>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ARCHITECTURE_CHECKLIST.map((item) => {
              const isReady = item.status === 'ready';
              return (
                <Surface
                  key={item.id}
                  data-reveal="card"
                  variant="default"
                  className="flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-sans text-sm font-semibold text-ink">{item.label}</h3>
                      {isReady ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-status-available"
                          aria-label="Ready"
                        />
                      ) : (
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                          aria-label="Deferred"
                        />
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.detail}</p>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                    {isReady ? 'Configured' : 'Deferred to later phase'}
                  </span>
                </Surface>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Design token preview */}
      <Section tone="canvas" spacing="default">
        <Container>
          <div>
            <h2 className="font-display text-3xl font-medium tracking-[-0.01em] text-ink">
              Design System Tokens
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Warm ivory surfaces, canopy forest primary, burnished bronze accents, and semantic
              masterplan statuses.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {FOUNDATION_SWATCHES.map((swatch) => (
              <div
                key={swatch.token}
                className="overflow-hidden rounded-md border border-border bg-surface"
              >
                <div
                  className="h-16 w-full border-b border-border/60"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
                <div className="p-3.5">
                  <p className="text-sm font-semibold text-ink">{swatch.name}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{swatch.hex}</p>
                  <p className="mt-1.5 text-xs leading-snug text-ink-secondary">{swatch.role}</p>
                </div>
              </div>
            ))}
          </div>

          <Divider className="my-8" />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PLOT_STATUS_TOKENS.map((swatch) => (
              <div
                key={swatch.token}
                className="flex items-center gap-3 rounded-md border border-border bg-surface px-4 py-3"
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-ink/10"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{swatch.name}</p>
                  <p className="truncate font-mono text-[11px] text-ink-muted">
                    {swatch.token} · {swatch.hex}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>
    </div>
  );
}
