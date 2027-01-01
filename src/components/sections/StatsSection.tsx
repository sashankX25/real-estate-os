import { useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import type { AnimatedStat } from '@/data/corporate';
import { gsap, withScrollMotion } from '@/lib/motion';

export interface StatsSectionProps {
  readonly stats: readonly AnimatedStat[];
  readonly eyebrow?: string;
  readonly badgeLabel?: string;
}

function formatStatValue(value: number, stat: AnimatedStat): string {
  const decimals = stat.decimals ?? 0;
  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : new Intl.NumberFormat('en-IN').format(Math.round(value));
  return `${stat.prefix ?? ''}${formatted}${stat.suffix}`;
}

export function StatsSection({
  stats,
  eyebrow = 'Track Record',
  badgeLabel,
}: StatsSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stats.length === 0) return;
    return withScrollMotion(sectionRef.current, () => {
      const counters = sectionRef.current?.querySelectorAll<HTMLElement>('[data-stat-index]');
      if (!counters) return;

      counters.forEach((el) => {
        const index = Number(el.dataset.statIndex);
        const stat = stats[index];
        if (!stat) return;

        const proxy = { val: 0 };
        gsap.to(proxy, {
          val: stat.target,
          duration: 1.35,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = formatStatValue(proxy.val, stat);
          },
          onComplete: () => {
            el.textContent = formatStatValue(stat.target, stat);
          },
        });
      });
    });
  }, [stats]);

  if (stats.length === 0) return null;

  return (
    <Section
      aria-label="Key figures"
      tone="muted"
      spacing="default"
      className="border-y border-border"
    >
      <Container>
        <div ref={sectionRef}>
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {eyebrow}
            </p>
            {badgeLabel ? <Badge tone="accent">{badgeLabel}</Badge> : null}
          </div>

          <dl className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-border-strong/60">
            {stats.map((stat, idx) => (
              <div
                key={stat.id}
                className="flex flex-col lg:px-8 lg:first:pl-0 lg:last:pr-0"
              >
                <dd
                  data-stat-index={idx}
                  className="font-display text-5xl font-medium leading-none tracking-[-0.02em] text-brand sm:text-6xl"
                >
                  {formatStatValue(stat.target, stat)}
                </dd>
                <dt className="mt-4 text-sm font-semibold text-ink">{stat.label}</dt>
                <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                  {stat.detail}
                </span>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </Section>
  );
}
