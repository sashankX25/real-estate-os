import type { EntityId, GeoPoint, ISODateString } from './common';

export type LandmarkCategory =
  | 'connectivity'
  | 'employment'
  | 'education'
  | 'healthcare'
  | 'retail'
  | 'growth-driver';

export interface LocationLandmark {
  readonly id: EntityId;
  readonly projectId: EntityId;
  readonly name: string;
  readonly category: LandmarkCategory;
  readonly distanceKm?: number;
  readonly driveTimeMinutes?: number;
  readonly coordinates?: GeoPoint;
  readonly description?: string;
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
