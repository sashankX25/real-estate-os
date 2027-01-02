import type { EntityId, ISODateString } from './common';

export type PlotStatus = 'available' | 'reserved' | 'sold' | 'blocked' | 'amenity';

export type MarkerCategory =
  | 'towers'
  | 'villas'
  | 'clubhouse'
  | 'amenities'
  | 'entrance'
  | 'facilities';

export type MarkerStatus = 'available' | 'reserved' | 'sold' | 'planned' | 'open';

/**
 * Interactive SVG overlay marker using normalized coordinates (0..1 relative to image width/height).
 * Keeps placement exact across responsive screen sizes, zoom levels, and different image dimensions.
 */
export interface MasterplanMarker {
  readonly id: EntityId;
  readonly code: string;
  readonly title: string;
  readonly category: MarkerCategory;
  /** Optional custom category label (normalized for filters, legends, and popovers). */
  readonly customCategoryLabel?: string;
  readonly description: string;
  readonly status: MarkerStatus;
  readonly x: number;
  readonly y: number;
  readonly areaLabel?: string;
  readonly phaseLabel?: string;
  readonly imageUrl?: string;
  readonly imageAlt?: string;
  readonly imageMediaId?: EntityId;
  readonly imageFileName?: string;
}

export interface MasterplanInteractiveConfig {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly title: string;
  readonly subtitle: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly imageMediaId?: EntityId;
  readonly imageFileName?: string;
  readonly downloadUrl?: string;
  readonly downloadFileName?: string;
  readonly downloadLabel?: string;
  readonly markers: readonly MasterplanMarker[];
  readonly notes?: readonly string[];
  readonly isDemoData?: boolean;
}

export type SvgGeometry =
  | { readonly type: 'polygon'; readonly points: string }
  | { readonly type: 'path'; readonly d: string }
  | {
      readonly type: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number;
    };

export interface MasterplanUnit {
  readonly id: EntityId;
  readonly code: string;
  readonly phase?: string;
  readonly facing?: 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';
  readonly areaSqFt: number;
  readonly dimensionsLabel?: string;
  readonly status: PlotStatus;
  readonly priceDisplay?: string;
  readonly cornerPlot?: boolean;
  readonly geometry: SvgGeometry;
  readonly notes?: string;
}

export interface MasterplanLayer {
  readonly id: EntityId;
  readonly name: string;
  readonly kind: 'plots' | 'roads' | 'parks' | 'amenities' | 'labels' | 'boundaries';
  readonly visibleByDefault: boolean;
}

export interface MasterplanDocument {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly title: string;
  readonly viewBox: string;
  readonly backgroundImageUrl?: string;
  readonly layers: readonly MasterplanLayer[];
  readonly units: readonly MasterplanUnit[];
  readonly version: number;
  readonly updatedAt: ISODateString;
  readonly isDemoData?: boolean;
}
