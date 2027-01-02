import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { gsap, MOTION_EASE, withScrollMotion } from '@/lib/motion';
import { getOnDarkMediaStyle } from '@/lib/theme/colorTheme';

export interface HeroSectionProps {
  readonly eyebrow: string;
  readonly headline: string;
  readonly subheadline: string;
  readonly primaryCta: { readonly label: string; readonly href: string };
  readonly secondaryCta: { readonly label: string; readonly href: string };
  readonly image: {
    readonly url: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
  readonly caption?: string;
  readonly focalPoint?: string;
  readonly overlayOpacity?: number;
}

export function HeroSection({
  eyebrow,
  headline,
  subheadline,
  primaryCta,
  secondaryCta,
  image,
  caption,
  focalPoint = '50% 50%',
  overlayOpacity = 0.6,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    return withScrollMotion(heroRef.current, () => {
      if (!bgRef.current) return;
      gsap.fromTo(
        bgRef.current,
        { scale: 1.06, yPercent: 0 },
        {
          scale: 1.12,
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    });
  }, []);

  const clampedOverlay = Math.min(0.95, Math.max(0.2, overlayOpacity));

  return (
    <section
      ref={heroRef}
      style={getOnDarkMediaStyle()}
      aria-label="Hero"
      className="relative flex min-h-svh w-full items-end overflow-hidden bg-surface-deep text-ink-inverse"
    >
      {/* Full-bleed architectural twilight photography */}
      <img
        ref={bgRef}
        src={image.url}
        alt={image.alt}
        width={image.width}
        height={image.height}
        decoding="async"
        fetchPriority="high"
        style={{ objectPosition: focalPoint }}
        className="absolute inset-0 h-full w-full object-cover will-change-transform"
      />

      {/* Restrained architectural scrims for strong text contrast */}
      <div
        aria-hidden="true"
        style={{ opacity: clampedOverlay / 0.6 }}
        className="absolute inset-0 bg-gradient-to-t from-[#0D1A15]/92 via-[#0F1F19]/46 to-[#0F1F19]/38"
      />
      <div
        aria-hidden="true"
        style={{ opacity: clampedOverlay / 0.6 }}
        className="absolute inset-0 bg-gradient-to-r from-[#0D1A15]/75 via-[#0F1F19]/24 to-transparent"
      />

      <Container className="relative z-10 pb-16 pt-32 sm:pb-20 lg:pb-24">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: MOTION_EASE.editorial }}
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F0E8DA] drop-shadow-[0_1px_10px_rgba(10,18,14,0.45)]"
            >
              {eyebrow}
            </motion.p>

            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.08, ease: MOTION_EASE.editorial }}
              className="mt-5 font-display text-[2.75rem] font-medium leading-[1.03] tracking-[-0.02em] text-[#FAF8F4] drop-shadow-[0_2px_18px_rgba(10,18,14,0.45)] sm:text-6xl lg:text-[4.65rem]"
            >
              {headline}
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: MOTION_EASE.editorial }}
              className="mt-6 max-w-xl text-base leading-relaxed text-[#E9ECE8] sm:text-lg"
            >
              {subheadline}
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: MOTION_EASE.editorial }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <a
                href={primaryCta.href}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-[#FAF8F4] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#1A3128] transition-colors hover:bg-[#F0E8DA]"
              >
                <span>{primaryCta.label}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={secondaryCta.href}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-[#FAF8F4]/55 bg-[#0F1F19]/40 px-6 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF8F4] backdrop-blur-xs transition-colors hover:border-[#FAF8F4] hover:bg-[#FAF8F4]/15"
              >
                <span>{secondaryCta.label}</span>
              </a>
            </motion.div>
          </div>

          <div className="flex items-center justify-between gap-6 lg:flex-col lg:items-end lg:gap-4">
            <a
              href="#overview"
              className="group inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-inverse/80 transition-colors hover:text-ink-inverse"
            >
              <span>Scroll to explore</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-inverse/35 transition-colors group-hover:border-ink-inverse">
                <ArrowDown
                  className={reducedMotion ? 'h-4 w-4' : 'h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5'}
                  aria-hidden="true"
                />
              </span>
            </a>

            {caption ? (
              <p className="hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em] text-ink-inverse/65 lg:block">
                {caption}
              </p>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
