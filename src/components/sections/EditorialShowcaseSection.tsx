import { useEffect, useRef } from 'react';
import { Container } from '@/components/ui/Container';
import { LayeredImageCarousel } from '@/components/ui/LayeredImageCarousel';
import { Section } from '@/components/ui/Section';
import type { ShowcaseHighlight } from '@/data/corporate';
import { gsap, withScrollMotion } from '@/lib/motion';
import type { MediaAsset } from '@/types';

export interface EditorialShowcaseSectionProps {
  readonly eyebrow: string;
  readonly headline: string;
  readonly body: string;
  readonly image: {
    readonly url: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
  readonly slides?: readonly MediaAsset[];
  readonly highlights: readonly ShowcaseHighlight[];
}

export function EditorialShowcaseSection({
  eyebrow,
  headline,
  body,
  image,
  slides,
  highlights,
}: EditorialShowcaseSectionProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const useStack = Boolean(slides && slides.length >= 3);

  useEffect(() => {
    if (useStack) return;
    return withScrollMotion(wrapperRef.current, () => {
      if (!imageRef.current) return;
      gsap.fromTo(
        imageRef.current,
        { scale: 1.08, yPercent: -4 },
        {
          scale: 1.0,
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    });
  }, [useStack]);

  return (
    <Section id="showcase" tone="deep" spacing="spacious" className="scroll-mt-16 overflow-x-clip">
      <Container>
        <div ref={wrapperRef}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent-soft">
                {eyebrow}
              </p>
              <h2 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink-inverse sm:text-5xl lg:text-6xl">
                {headline}
              </h2>
            </div>

            <div className="lg:col-span-5">
              <p className="text-base leading-relaxed text-ink-inverse-muted">{body}</p>
            </div>
          </div>

          {useStack && slides ? (
            <div className="mt-12">
              <LayeredImageCarousel
                slides={slides}
                intervalMs={2000}
                theme="dark"
                ariaLabel="Architectural craft layered showcase"
              />
            </div>
          ) : (
            <figure className="mt-12 overflow-hidden rounded-sm border border-border-inverse bg-brand/40">
              <div className="aspect-[16/9] w-full overflow-hidden">
                <img
                  ref={imageRef}
                  src={image.url}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center will-change-transform"
                />
              </div>
            </figure>
          )}

          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-border-inverse pt-8 md:grid-cols-3">
            {highlights.map((item) => (
              <div key={item.id}>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-soft">
                  {item.label}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-inverse-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
