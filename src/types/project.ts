import type { EntityId, GeoPoint, ISODateString, MediaAsset, SeoMeta } from './common';

export type ProjectStatus = 'upcoming' | 'ongoing' | 'ready' | 'completed' | 'archived';

export type ProjectCategory =
  | 'plotted-development'
  | 'villas'
  | 'apartments'
  | 'commercial'
  | 'mixed-use';

export interface ProjectTheme {
  readonly primaryColor?: string;
  readonly accentColor?: string;
  readonly surfaceColor?: string;
}

export interface ProjectHighlight {
  readonly id: EntityId;
  readonly label: string;
  readonly value: string;
  readonly note?: string;
}

export interface ProjectAmenity {
  readonly id: EntityId;
  readonly name: string;
  readonly category: string;
  readonly description?: string;
  readonly iconName?: string;
  readonly media?: MediaAsset;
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
  readonly amenities: readonly ProjectAmenity[];
  readonly specifications: readonly ProjectSpecification[];
  readonly theme?: ProjectTheme;
  readonly seo: SeoMeta;
  readonly published: boolean;
  readonly updatedAt: ISODateString;
  readonly isDemoData?: boolean;
}
