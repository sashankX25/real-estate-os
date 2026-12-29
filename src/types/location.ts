import type { EntityId, GeoPoint, ISODateString } from './common';

export type LandmarkCategory =
  | 'connectivity'
  | 'employment'
  | 'education'
  | 'healthcare'
  | 'retail'
  | 'growth-driver';

export interface SchematicPoint {
  readonly x: number; // Normalized 0..1 relative to schematic map width
  readonly y: number; // Normalized 0..1 relative to schematic map height
}

export interface LocationLandmark {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly name: string;
  readonly category: LandmarkCategory;
  readonly distanceKm?: number;
  readonly driveTimeMinutes?: number;
  readonly coordinates?: GeoPoint;
  readonly description?: string;
  /** Optional normalized coordinates (0..1) for the illustrative SVG schematic map. */
  readonly mapPosition?: SchematicPoint;
  /** Optional SVG path `d` string in schematic viewBox space (960x600) from project origin to landmark. */
  readonly routePath?: string;
}

export interface ConnectivityMapConfig {
  readonly viewBoxWidth: number;
  readonly viewBoxHeight: number;
  readonly projectLabel: string;
  readonly projectPoint: SchematicPoint;
  readonly primaryCorridorLabel: string;
  readonly secondaryCorridorLabel: string;
  readonly ringRoadLabel: string;
  readonly isDemoData?: boolean;
}

export interface LocationProfile {
  readonly projectId: EntityId;
  readonly center?: GeoPoint;
  readonly addressLine: string;
  readonly zoomLevel: number;
  readonly landmarks: readonly LocationLandmark[];
  readonly directionsUrl?: string;
  readonly isDemoData?: boolean;
  readonly updatedAt?: ISODateString;
}
