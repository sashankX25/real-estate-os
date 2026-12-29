import { useEffect, useRef } from 'react';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { gsap, withScrollMotion } from '@/lib/motion';

export interface OverviewSectionProps {
  readonly eyebrow: string;
  readonly headline: string;
  readonly paragraphs: readonly string[];
  readonly pillars: readonly { readonly label: string; readonly value: string }[];
  readonly image: {
    readonly url: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
}

export function OverviewSection({
  eyebrow,
  headline,
  paragraphs,
  pillars,
  image,
}: OverviewSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return withScrollMotion(sectionRef.current, () => {
      gsap.from('[data-overview-reveal]', {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    });
  }, []);

  return (
    <Section id="overview" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>
        <div ref={sectionRef} className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <p
              data-overview-reveal
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent"
            >
              {eyebrow}
            </p>
            <h2
              data-overview-reveal
              className="mt-4 font-display text-4xl font-medium leading-[1.1] tracking-[-0.015em] text-ink sm:text-5xl"
            >
              {headline}
            </h2>

            <div className="mt-6 space-y-4">
              {paragraphs.map((paragraph, index) => (
                <p
                  key={index}
                  data-overview-reveal
                  className="text-base leading-relaxed text-ink-secondary"
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <div
              data-overview-reveal
              className="mt-10 grid grid-cols-1 gap-5 border-t border-border pt-7 sm:grid-cols-3"
            >
              {pillars.map((pillar) => (
                <div key={pillar.label}>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                    {pillar.label}
                  </p>
                  <p className="mt-1.5 text-sm leading-snug text-ink-muted">{pillar.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div data-overview-reveal className="lg:col-span-6">
            <figure className="relative overflow-hidden rounded-sm border border-border bg-surface-muted">
              <img
                src={image.url}
                alt={image.alt}
                width={image.width}
                height={image.height}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
              />
            </figure>
          </div>
        </div>
      </Container>
    </Section>
  );
}
