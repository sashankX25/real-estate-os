import type { EntityId, GeoPoint, ISODateString, MediaAsset, SeoMeta } from './common';
import type {
  ProjectEnquiryPromptConfig,
  ReraApplicabilityStatus,
  SectionVisualStyle,
} from './design';
import type { ConnectivityMapConfig, LocationLandmark } from './location';
import type { MasterplanInteractiveConfig } from './masterplan';

export type ProjectStatus = 'upcoming' | 'ongoing' | 'ready' | 'completed' | 'archived';

export type ProjectCategory =
  | 'plotted-development'
  | 'villas'
  | 'apartments'
  | 'commercial'
  | 'mixed-use';

export type MicrositeThemeSectionKey =
  | 'global'
  | 'header'
  | 'hero'
  | 'overview'
  | 'stats'
  | 'amenities'
  | 'environment'
  | 'specifications'
  | 'gallery'
  | 'location'
  | 'masterplan'
  | 'documents'
  | 'enquire'
  | 'footer';

export interface ProjectTheme {
  readonly primaryColor?: string;
  readonly accentColor?: string;
  readonly surfaceColor?: string;
  readonly presetId?: string;
  readonly typographyPresetId?: string;
  readonly sectionBackgrounds?: Partial<Record<MicrositeThemeSectionKey, string>>;
  readonly sectionStyles?: Partial<Record<MicrositeThemeSectionKey, SectionVisualStyle>>;
}

export interface ProjectHighlight {
  readonly id: EntityId;
  readonly label: string;
  readonly value: string;
  readonly note?: string;
}

export interface ProjectStatItem {
  readonly id: string;
  readonly target: number;
  readonly decimals?: number;
  readonly prefix?: string;
  readonly suffix: string;
  readonly label: string;
  readonly detail?: string;
}

export interface ProjectAmenity {
  readonly id: EntityId;
  readonly name: string;
  readonly category: string;
  readonly description?: string;
  readonly iconName?: string;
  readonly media?: MediaAsset;
  /** Optional CSS object-position focal point (e.g. "50% 35%", "center top"). */
  readonly focalPoint?: string;
  /** Optional explicit ordering index for CMS sorting. */
  readonly order?: number;
}

export interface LivingFramesSectionData {
  readonly eyebrow?: string;
  readonly headline?: string;
  readonly subtitle?: string;
  readonly description?: string;
  readonly ctaLabel?: string;
  readonly ctaHref?: string;
  readonly slides: readonly ProjectAmenity[];
}

export interface ProjectSpecification {
  readonly id: EntityId;
  readonly layer: 'surface' | 'underground' | 'structural' | 'utilities';
  readonly title: string;
  readonly summary: string;
}

export interface ProjectRegistration {
  readonly label: string;
  readonly reraNumber: string;
  readonly jurisdiction?: string;
  readonly authorityUrl?: string;
  readonly applicabilityStatus?: ReraApplicabilityStatus;
  readonly promoterName?: string;
  readonly verificationDate?: string;
  /** Admin-only verification note — stripped before public API responses. */
  readonly verificationNote?: string;
}

export interface ProjectShowcase {
  readonly eyebrow: string;
  readonly headline: string;
  readonly body: string;
  readonly image: MediaAsset;
  readonly callouts: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly value: string;
  }>;
}

export interface ProjectMasterplanPreview {
  readonly title: string;
  readonly subtitle: string;
  readonly image: MediaAsset;
  readonly downloadUrl?: string;
  readonly downloadFileName?: string;
  readonly downloadLabel?: string;
  readonly notes?: readonly string[];
}

export interface ProjectLocationInfo {
  readonly addressLine: string;
  readonly corridorSummary: string;
  readonly mapPlaceholderNote: string;
  readonly landmarks: readonly LocationLandmark[];
  readonly connectivityMap?: ConnectivityMapConfig;
}

export interface ProjectHighlightsSectionData {
  readonly eyebrow: string;
  readonly headline: string;
  readonly introduction: string;
  readonly description?: string;
  readonly locationLabel?: string;
  readonly highlights: readonly ProjectHighlight[];
  readonly stats?: readonly ProjectStatItem[];
  readonly cta?: {
    readonly label: string;
    readonly href: string;
  };
  readonly slides?: readonly MediaAsset[];
  readonly demoLabel?: string;
}

export interface ProjectSourceReference {
  readonly id: string;
  readonly field: string;
  readonly pageNumber: number | string;
  readonly excerpt: string;
  readonly status: 'verified' | 'review' | 'conflict' | 'missing';
  readonly note?: string;
}

/**
 * Core data-driven contract for an independent project microsite.
 * UI components consume this schema rather than hardcoding project copy.
 */
export interface ProjectRecord {
  readonly id: EntityId;
  readonly slug: string;
  readonly name: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly overviewParagraphs?: readonly string[];
  readonly developerName?: string;
  readonly category: ProjectCategory;
  readonly status: ProjectStatus;
  readonly locationLabel: string;
  readonly coordinates?: GeoPoint;
  readonly startingPriceDisplay?: string;
  readonly pricePerSqFtDisplay?: string;
  readonly totalAreaDisplay?: string;
  readonly unitCount?: number;
  readonly registrations: readonly ProjectRegistration[];
  readonly heroMedia?: MediaAsset;
  readonly brochureAsset?: MediaAsset;
  readonly gallery: readonly MediaAsset[];
  readonly highlights: readonly ProjectHighlight[];
  readonly highlightsSection?: ProjectHighlightsSectionData;
  readonly stats?: readonly ProjectStatItem[];
  readonly showcase?: ProjectShowcase;
  readonly amenities: readonly ProjectAmenity[];
  readonly amenitiesSection?: Omit<LivingFramesSectionData, 'slides'>;
  readonly environmentSection?: LivingFramesSectionData;
  readonly specifications: readonly ProjectSpecification[];
  readonly masterplanPreview?: ProjectMasterplanPreview;
  readonly masterplanInteractive?: MasterplanInteractiveConfig;
  readonly location?: ProjectLocationInfo;
  readonly theme?: ProjectTheme;
  readonly enquiryPrompt?: ProjectEnquiryPromptConfig;
  readonly documents?: readonly import('./cms').ProjectDocument[];
  /** Internal Admin-only brochure/source traceability. Stripped before public API responses. */
  readonly sourceReferences?: readonly ProjectSourceReference[];
  readonly heroCtaLabel?: string;
  readonly secondaryCtaLabel?: string;
  readonly seo: SeoMeta;
  readonly published: boolean;
  readonly publicationStatus?: 'draft' | 'published' | 'unpublished' | 'archived';
  readonly hasUnpublishedChanges?: boolean;
  readonly contentVersion?: number;
  readonly publishedAt?: ISODateString;
  readonly siteLocationId?: EntityId;
  readonly publishedConnectivity?: import('./location').ConnectivityStudioDocument | null;
  readonly updatedAt: ISODateString;
  readonly isDemoData?: boolean;
  readonly featured?: boolean;
}
