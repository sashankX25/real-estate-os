export type EntityId = string;
export type ISODateString = string;

export interface MediaAsset {
  readonly id: EntityId;
  readonly url: string;
  readonly alt: string;
  readonly caption?: string;
  readonly width?: number;
  readonly height?: number;
  readonly kind: 'image' | 'video' | 'document' | 'svg';
}

export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
}

export interface SeoMeta {
  readonly title: string;
  readonly description: string;
  readonly ogImageUrl?: string;
  readonly canonicalUrl?: string;
  readonly noIndex?: boolean;
}

export interface DataProvenance {
  readonly source: 'demo' | 'supabase';
  readonly updatedAt: ISODateString;
}
