import type { MediaAsset } from './common';

export type HomepageSectionId =
  | 'overview'
  | 'stats'
  | 'projects'
  | 'expertise'
  | 'showcase'
  | 'enquire';

export type PopupFrequency = 'every_visit' | 'once_per_session' | 'once_per_day';

export interface HomepageCtaLink {
  readonly label: string;
  readonly href: string;
}

export interface HomepageHeroConfig {
  readonly eyebrow: string;
  readonly headline: string;
  readonly subheadline: string;
  readonly primaryCta: HomepageCtaLink;
  readonly secondaryCta: HomepageCtaLink;
  readonly image: {
    readonly url: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
  readonly focalPoint: string;
  /** 0.25 to 0.90 overlay darkness multiplier */
  readonly overlayOpacity: number;
  readonly caption: string;
}

export interface HomepagePillar {
  readonly label: string;
  readonly value: string;
}

export interface HomepageStatItem {
  readonly id: string;
  readonly target: number;
  readonly decimals?: number;
  readonly prefix?: string;
  readonly suffix: string;
  readonly label: string;
  readonly detail: string;
  /** Internal CMS verification/source note (never shown publicly). */
  readonly sourceNote?: string;
  readonly enabled?: boolean;
}

export interface HomepageExpertiseItem {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly summary: string;
  readonly icon: 'compass' | 'building' | 'handshake' | 'shield';
  readonly deliverable: string;
  readonly enabled?: boolean;
}

export interface HomepageShowcaseHighlight {
  readonly id: string;
  readonly label: string;
  readonly text: string;
}

export interface HomepageSectionConfig {
  readonly id: HomepageSectionId;
  readonly label: string;
  readonly enabled: boolean;
  readonly eyebrow?: string;
  readonly headline?: string;
  readonly description?: string;
  readonly paragraphs?: readonly string[];
  readonly pillars?: readonly HomepagePillar[];
  readonly image?: Pick<MediaAsset, 'url' | 'alt' | 'width' | 'height'>;
}

export interface HomepageFeaturedProjectItem {
  readonly projectId: string;
  readonly titleOverride?: string;
  readonly descriptionOverride?: string;
}

export interface HomepageFeaturedProjectsConfig {
  readonly enabled: boolean;
  /** When empty, shows all published projects in default order. */
  readonly items: readonly HomepageFeaturedProjectItem[];
}

export interface HomepageContactConfig {
  readonly eyebrow: string;
  readonly headline: string;
  readonly description: string;
  readonly submitLabel: string;
  readonly phone: string;
  readonly email: string;
  readonly officeAddress: string;
}

export interface HomepageFooterConfig {
  readonly introduction: string;
  readonly copyrightText: string;
  readonly links: readonly HomepageCtaLink[];
}

export interface FeaturedProjectPopupConfig {
  readonly enabled: boolean;
  readonly projectId: string;
  readonly headline: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly ctaLabel: string;
  readonly delaySeconds: number;
  readonly frequency: PopupFrequency;
}

export interface HomepageSeoConfig {
  readonly title: string;
  readonly description: string;
}

export interface HomepageConfig {
  readonly hero: HomepageHeroConfig;
  readonly sections: readonly HomepageSectionConfig[];
  readonly stats: readonly HomepageStatItem[];
  readonly expertiseItems: readonly HomepageExpertiseItem[];
  readonly showcaseHighlights: readonly HomepageShowcaseHighlight[];
  readonly showcaseSlides: readonly MediaAsset[];
  readonly featuredProjects: HomepageFeaturedProjectsConfig;
  readonly contact: HomepageContactConfig;
  readonly footer: HomepageFooterConfig;
  readonly featuredPopup: FeaturedProjectPopupConfig;
  readonly seo: HomepageSeoConfig;
}
