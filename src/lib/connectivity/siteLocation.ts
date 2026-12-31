import type {
  ConnectivityDestination,
  ConnectivityRoute,
  ConnectivityStudioDocument,
  SchematicPoint,
} from '@/types';

/**
 * Normalized distance threshold (~8px on a 1000px map) above which a route's starting point
 * is flagged as drifted from the project's primary `site_location` anchor.
 */
export const SITE_DRIFT_THRESHOLD = 0.008;

export function isSiteLocationPin(
  dest: Pick<ConnectivityDestination, 'id' | 'pinType'>,
  siteLocationId?: string,
): boolean {
  if (dest.pinType === 'site_location') return true;
  if (siteLocationId && dest.id === siteLocationId) return true;
  return false;
}

export function getPrimarySiteLocation(
  destinations: readonly ConnectivityDestination[],
  siteLocationId?: string,
): ConnectivityDestination | null {
  const byType = destinations.find((d) => d.pinType === 'site_location');
  if (byType) return byType;
  if (siteLocationId) {
    return destinations.find((d) => d.id === siteLocationId) ?? null;
  }
  return null;
}

export function getExternalDestinations(
  destinations: readonly ConnectivityDestination[],
  siteLocationId?: string,
): ConnectivityDestination[] {
  return destinations.filter((d) => !isSiteLocationPin(d, siteLocationId));
}

export function sortDestinationsWithSiteFirst(
  destinations: readonly ConnectivityDestination[],
  siteLocationId?: string,
): ConnectivityDestination[] {
  const site = getPrimarySiteLocation(destinations, siteLocationId);
  const externals = destinations.filter((d) => !site || d.id !== site.id);
  return site ? [site, ...externals] : externals;
}

export function computeNormalizedDistance(a: SchematicPoint, b: SchematicPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Safe audit & migration helper guaranteeing at most one primary `site_location` pin per project.
 * - Preserves explicit `pinType: 'site_location'` records and sorts them first.
 * - Uses `artwork.siteLocationId` if it points to an existing record.
 * - Synthesizes a dedicated `site-${projectId}` record from `artwork.projectPoint` when unambiguously configured.
 * - NEVER guesses which external destination is the site based on name or array position.
 */
export function ensureProjectSiteLocation(doc: ConnectivityStudioDocument): ConnectivityStudioDocument {
  const projectId = doc.artwork.projectId;
  const now = new Date().toISOString();
  const explicitSites = doc.destinations.filter((d) => d.pinType === 'site_location');

  let sitePin: ConnectivityDestination | null = explicitSites[0] ?? null;
  if (!sitePin && doc.artwork.siteLocationId) {
    const matched = doc.destinations.find((d) => d.id === doc.artwork.siteLocationId);
    if (matched) sitePin = { ...matched, pinType: 'site_location' };
  }

  if (!sitePin && !doc.artwork.needsSiteSelection) {
    const pt = doc.artwork.projectPoint;
    if (
      pt &&
      typeof pt.x === 'number' &&
      typeof pt.y === 'number' &&
      Number.isFinite(pt.x) &&
      Number.isFinite(pt.y)
    ) {
      sitePin = {
        id: doc.artwork.siteLocationId || `site-${projectId}`,
        projectId,
        pinType: 'site_location',
        name: doc.artwork.projectLabel || 'Project Site Location',
        category: 'connectivity',
        icon: 'map-pin',
        position: { x: pt.x, y: pt.y },
        description: 'Primary project site location anchor. All destinations and routes originate here.',
        distanceVerified: false,
        isDemoData: doc.artwork.isDemoData,
        updatedAt: now,
      };
    }
  }

  if (!sitePin) {
    // Ambiguous legacy data: leave flagged for explicit admin selection.
    return {
      ...doc,
      artwork: { ...doc.artwork, needsSiteSelection: doc.destinations.length > 0 },
    };
  }

  const normalizedSite: ConnectivityDestination = {
    ...sitePin,
    projectId,
    pinType: 'site_location',
    distanceKm: undefined,
    driveTimeMinutes: undefined,
    routeId: undefined,
  };

  // Dedupe any stray duplicate site markers without silently deleting external destinations.
  const externalDests = doc.destinations
    .filter((d) => d.id !== normalizedSite.id && d.pinType !== 'site_location')
    .map((d) => ({ ...d, projectId, pinType: 'destination' as const }));

  const routes = doc.routes.map((r) => {
    const drift =
      r.waypoints.length > 0
        ? Math.round(computeNormalizedDistance(r.waypoints[0], normalizedSite.position) * 10000) / 10000
        : 0;
    return {
      ...r,
      projectId,
      originSiteLocationId: r.originSiteLocationId || normalizedSite.id,
      originDriftDistance: drift > SITE_DRIFT_THRESHOLD ? drift : 0,
      needsOriginReview: Boolean(r.needsOriginReview && drift > SITE_DRIFT_THRESHOLD),
    };
  });

  return {
    ...doc,
    artwork: {
      ...doc.artwork,
      siteLocationId: normalizedSite.id,
      projectLabel: normalizedSite.name,
      projectPoint: normalizedSite.position,
      needsSiteSelection: false,
    },
    destinations: [normalizedSite, ...externalDests],
    routes,
  };
}

/**
 * Flags all project routes whose starting point no longer matches the new site location coordinates.
 * NEVER silently mutates or distorts manually placed waypoints.
 */
export function flagDriftedRoutesForSiteMove(
  routes: readonly ConnectivityRoute[],
  siteLocationId: string,
  newSitePoint: SchematicPoint,
): { routes: ConnectivityRoute[]; flaggedCount: number } {
  let flaggedCount = 0;
  const now = new Date().toISOString();
  const next = routes.map((route) => {
    if (route.waypoints.length === 0) {
      return { ...route, originSiteLocationId: siteLocationId, needsOriginReview: false, originDriftDistance: 0 };
    }
    const drift = Math.round(computeNormalizedDistance(route.waypoints[0], newSitePoint) * 10000) / 10000;
    const isDrifted = drift > SITE_DRIFT_THRESHOLD;
    if (isDrifted) flaggedCount += 1;
    return {
      ...route,
      originSiteLocationId: siteLocationId,
      originDriftDistance: isDrifted ? drift : 0,
      needsOriginReview: isDrifted,
      updatedAt: isDrifted ? now : route.updatedAt,
    };
  });
  return { routes: next, flaggedCount };
}

/**
 * Snaps ONLY the starting anchor (`waypoints[0]`) to the new site location after explicit admin confirmation.
 * Stores the original ordered waypoints array inside `previousWaypoints` for recovery.
 */
export function snapRouteStartToSite(
  route: ConnectivityRoute,
  siteLocationId: string,
  newSitePoint: SchematicPoint,
): ConnectivityRoute {
  const previousWaypoints = route.previousWaypoints ?? route.waypoints;
  const nextWaypoints =
    route.waypoints.length === 0
      ? [newSitePoint]
      : [newSitePoint, ...route.waypoints.slice(1)];
  return {
    ...route,
    originSiteLocationId: siteLocationId,
    previousWaypoints,
    waypoints: nextWaypoints,
    needsOriginReview: false,
    originDriftDistance: 0,
    updatedAt: new Date().toISOString(),
  };
}

/** Restores previously saved route geometry prior to an origin snap adjustment. */
export function restoreRoutePreviousGeometry(route: ConnectivityRoute): ConnectivityRoute {
  if (!route.previousWaypoints || route.previousWaypoints.length === 0) return route;
  return {
    ...route,
    waypoints: route.previousWaypoints,
    previousWaypoints: undefined,
    updatedAt: new Date().toISOString(),
  };
}
