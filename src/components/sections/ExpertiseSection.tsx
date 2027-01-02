import { useEffect, useRef } from 'react';
import { Building2, Compass, Handshake, ShieldCheck } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import type { ExpertiseItem } from '@/data/corporate';
import { gsap, withScrollMotion } from '@/lib/motion';

const ICON_MAP = {
  compass: Compass,
  building: Building2,
  handshake: Handshake,
  shield: ShieldCheck,
} as const;

export interface ExpertiseSectionProps {
  readonly items: readonly ExpertiseItem[];
  readonly eyebrow?: string;
  readonly headline?: string;
  readonly description?: string;
}

export function ExpertiseSection({
  items,
  eyebrow = 'Capabilities',
  headline = 'From raw parcel to enduring neighbourhood.',
  description = 'Integrated development planning and mandate discipline across every stage of a real estate lifecycle.',
}: ExpertiseSectionProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return withScrollMotion(listRef.current, () => {
      gsap.from('[data-expertise-item]', {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: listRef.current,
          start: 'top 80%',
          once: true,
        },
      });
    });
  }, []);

  return (
    <Section
      id="expertise"
      tone="muted"
      spacing="spacious"
      className="scroll-mt-16 border-y border-border"
    >
      <Container>
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            {eyebrow}
          </p>
          <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
            {headline}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            {description}
          </p>
        </div>

        <div
          ref={listRef}
          className="mt-14 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2 lg:gap-x-14"
        >
          {items.map((item) => {
            const Icon = ICON_MAP[item.icon];
            return (
              <div
                key={item.id}
                data-expertise-item
                className="flex flex-col border-t border-border-strong pt-7"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs tracking-[0.14em] text-accent">
                    {item.number}
                  </span>
                  <Icon className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
                </div>

                <h3 className="mt-5 font-display text-3xl font-medium tracking-[-0.01em] text-ink">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
                  {item.summary}
                </p>

                <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                  Output · {item.deliverable}
                </p>
              </div>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
