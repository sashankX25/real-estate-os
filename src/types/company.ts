import type { EntityId, MediaAsset, SeoMeta } from './common';
import type { CompanyLegalConfig } from './design';

export interface CompanyMetric {
  readonly id: EntityId;
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
}

export interface CompanyContact {
  readonly phone: string;
  readonly email: string;
  readonly officeAddress: string;
  readonly socialLinks: ReadonlyArray<{
    readonly label: string;
    readonly url: string;
  }>;
}

export interface CompanyProfile {
  readonly id: EntityId;
  readonly legalName: string;
  readonly brandName: string;
  readonly tagline: string;
  readonly summary: string;
  readonly logo?: MediaAsset;
  readonly metrics: readonly CompanyMetric[];
  readonly contact: CompanyContact;
  readonly seo: SeoMeta;
  readonly legal?: CompanyLegalConfig;
  readonly brandPreset?: 'aranya' | 'meraki' | 'custom';
  readonly isDemoData?: boolean;
}
