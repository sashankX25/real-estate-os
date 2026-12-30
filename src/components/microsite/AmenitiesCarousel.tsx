import type { LivingFramesSectionData, ProjectAmenity } from '@/types';
import { CinematicLivingFrames } from './CinematicLivingFrames';

export interface AmenitiesCarouselProps {
  readonly amenities: readonly ProjectAmenity[];
  readonly sectionCopy?: Omit<LivingFramesSectionData, 'slides'>;
  readonly isDemoData?: boolean;
}

/**
 * Amenities section rendered with the reusable Cinematic Living Frames engine
 * using the confident, energetic visual personality (3s autoplay, ~800ms Flip transition).
 */
export function AmenitiesCarousel({
  amenities,
  sectionCopy,
  isDemoData,
}: AmenitiesCarouselProps) {
  return (
    <CinematicLivingFrames
      sectionId="amenities"
      eyebrow={sectionCopy?.eyebrow || 'Amenities & Shared Spaces'}
      headline={sectionCopy?.headline || 'Composed for unhurried daily rituals.'}
      subtitle={sectionCopy?.subtitle}
      description={
        sectionCopy?.description ||
        'Every shared pavilion and landscaped terrace is calibrated for daily ease — balancing warm natural stone, generous volume, and effortless indoor-outdoor flow.'
      }
      ctaLabel={sectionCopy?.ctaLabel}
      ctaHref={sectionCopy?.ctaHref}
      slides={amenities}
      personality="energetic"
      isDemoData={isDemoData}
      ariaLabel="Project amenities"
    />
  );
}
