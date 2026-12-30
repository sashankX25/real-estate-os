import type { LivingFramesSectionData } from '@/types';
import { CinematicLivingFrames } from './CinematicLivingFrames';

export interface EnvironmentSectionProps {
  readonly data: LivingFramesSectionData;
  readonly isDemoData?: boolean;
}

/**
 * Environment & Landscape section rendered with the reusable Cinematic Living Frames engine
 * using the calm, botanical visual personality (4.6s autoplay, slower atmospheric reveals).
 */
export function EnvironmentSection({ data, isDemoData }: EnvironmentSectionProps) {
  if (!data.slides || data.slides.length === 0) return null;

  return (
    <CinematicLivingFrames
      sectionId="environment"
      eyebrow={data.eyebrow || 'Environment & Landscape'}
      headline={data.headline || 'Rooted in quiet canopy and living ground.'}
      subtitle={data.subtitle}
      description={data.description}
      ctaLabel={data.ctaLabel}
      ctaHref={data.ctaHref}
      slides={data.slides}
      personality="calm"
      isDemoData={isDemoData}
      ariaLabel="Environment and landscape spaces"
    />
  );
}
