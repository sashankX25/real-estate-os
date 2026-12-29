import type { EntityId, ISODateString } from './common';

export type PlotStatus = 'available' | 'reserved' | 'sold' | 'blocked' | 'amenity';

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
