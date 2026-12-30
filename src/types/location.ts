import type { EntityId, GeoPoint, ISODateString } from './common';

export type LandmarkCategory =
  | 'connectivity'
  | 'employment'
  | 'education'
  | 'healthcare'
  | 'retail'
  | 'recreation'
  | 'growth-driver';

export type RouteSmoothingMode = 'sharp' | 'balanced' | 'smooth';

export type LandmarkIconKey =
  | 'route'
  | 'train'
  | 'plane'
  | 'factory'
  | 'briefcase'
  | 'graduation-cap'
  | 'hospital'
  | 'shopping-bag'
  | 'trees'
  | 'landmark'
  | 'map-pin'
  | 'compass';

export interface SchematicPoint {
  readonly x: number; // Normalized 0..1 relative to map artwork width
  readonly y: number; // Normalized 0..1 relative to map artwork height
}

/**
 * Separated map artwork entity (Supabase-ready: `connectivity_maps`).
 * When `imageUrl` is omitted, the viewer renders the clearly labelled demo schematic SVG.
 */
export interface ConnectivityArtwork {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly name: string;
  readonly imageUrl?: string;
  readonly artworkBlobKey?: string;
  readonly fileSizeBytes?: number;
  readonly mimeType?: string;
  readonly width: number;
  readonly height: number;
  readonly projectLabel: string;
  readonly projectPoint: SchematicPoint;
  readonly primaryCorridorLabel?: string;
  readonly secondaryCorridorLabel?: string;
  readonly ringRoadLabel?: string;
  readonly showRegionalInset?: boolean;
  readonly isDemoData: boolean;
  readonly updatedAt: ISODateString;
}

/**
 * Separated route geometry entity (Supabase-ready: `connectivity_routes`).
 * Stored strictly as normalized 0..1 waypoints; NEVER used to calculate real distances.
 */
export interface ConnectivityRoute {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly name: string;
  /** Optional explicit inverse link to the owning destination record (`connectivity_destinations.id`). */
  readonly destinationId?: EntityId;
  readonly waypoints: readonly SchematicPoint[];
  readonly smoothing: RouteSmoothingMode;
  /** Optional multiplier (0.2..1) refining curve strength for balanced/smooth modes. */
  readonly smoothingScale?: number;
  readonly colorToken?: 'copper' | 'forest' | 'slate';
  readonly isDemoData?: boolean;
  readonly updatedAt: ISODateString;
}

export type RouteLinkStatus = 'linked' | 'unlinked' | 'missing' | 'insufficient';

/**
 * Separated destination record (Supabase-ready: `connectivity_destinations`).
 * Distance and travel time are strictly admin-entered and verified values.
 */
export interface ConnectivityDestination {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly name: string;
  readonly category: LandmarkCategory;
  readonly description?: string;
  readonly icon: LandmarkIconKey;
  readonly position: SchematicPoint;
  readonly distanceKm?: number;
  readonly driveTimeMinutes?: number;
  readonly distanceVerified?: boolean;
  readonly routeId?: EntityId;
  readonly isDemoData?: boolean;
  readonly updatedAt: ISODateString;
}

/** Complete Studio document persisted locally (or loaded from Supabase repositories later). */
export interface ConnectivityStudioDocument {
  readonly version: number;
  readonly artwork: ConnectivityArtwork;
  readonly destinations: readonly ConnectivityDestination[];
  readonly routes: readonly ConnectivityRoute[];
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
  readonly icon?: LandmarkIconKey;
  readonly routeId?: EntityId;
  readonly routeName?: string;
  /** Set by studioDocumentToLandmarks so the public map never fabricates a fallback curve for broken/unlinked Studio routes. */
  readonly routeStatus?: RouteLinkStatus;
  readonly distanceVerified?: boolean;
  /** Optional normalized coordinates (0..1) for the illustrative SVG schematic map. */
  readonly mapPosition?: SchematicPoint;
  /** Optional SVG path `d` string in schematic viewBox space from project origin to landmark. */
  readonly routePath?: string;
  /** Optional normalized route waypoints (preferred over static routePath when present). */
  readonly routeWaypoints?: readonly SchematicPoint[];
  readonly routeSmoothing?: RouteSmoothingMode;
  readonly routeSmoothingScale?: number;
}

export interface ConnectivityMapConfig {
  readonly viewBoxWidth: number;
  readonly viewBoxHeight: number;
  readonly projectLabel: string;
  readonly projectPoint: SchematicPoint;
  readonly primaryCorridorLabel: string;
  readonly secondaryCorridorLabel: string;
  readonly ringRoadLabel: string;
  readonly artworkUrl?: string;
  readonly showRegionalInset?: boolean;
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
