import type {
  ConnectivityArtwork,
  ConnectivityDestination,
  ConnectivityMapConfig,
  ConnectivityRoute,
  ConnectivityStudioDocument,
  LandmarkCategory,
  LandmarkIconKey,
  LocationLandmark,
} from '@/types';

export interface LandmarkCategoryMeta {
  readonly label: string;
  readonly shortCode: string;
  readonly color: string;
  readonly softBg: string;
  readonly defaultIcon: LandmarkIconKey;
}

/**
 * Exact 6 Studio categories: Connectivity, Industrial & Employment Hubs, Education,
 * Healthcare, Retail, and Recreation. Palette harmonized to ivory, slate-blue, forest-green, copper/gold.
 */
export const LANDMARK_CATEGORY_ORDER: readonly LandmarkCategory[] = [
  'connectivity',
  'employment',
  'education',
  'healthcare',
  'retail',
  'recreation',
];

export const LANDMARK_CATEGORY_META: Record<LandmarkCategory, LandmarkCategoryMeta> = {
  connectivity: {
    label: 'Connectivity',
    shortCode: 'C',
    color: '#2E4C61', // slate-blue
    softBg: '#E3ECF1',
    defaultIcon: 'route',
  },
  employment: {
    label: 'Industrial & Employment Hubs',
    shortCode: 'I',
    color: '#8C5C1C', // antique copper-gold
    softBg: '#F4ECDD',
    defaultIcon: 'factory',
  },
  education: {
    label: 'Education',
    shortCode: 'E',
    color: '#1F553E', // forest-green
    softBg: '#E4EFEA',
    defaultIcon: 'graduation-cap',
  },
  healthcare: {
    label: 'Healthcare',
    shortCode: 'H',
    color: '#84342C', // muted terracotta
    softBg: '#F6E7E5',
    defaultIcon: 'hospital',
  },
  retail: {
    label: 'Retail',
    shortCode: 'R',
    color: '#46545B', // cool slate
    softBg: '#E8ECEE',
    defaultIcon: 'shopping-bag',
  },
  recreation: {
    label: 'Recreation',
    shortCode: 'P',
    color: '#2D604A', // canopy sage-green
    softBg: '#E5EFEA',
    defaultIcon: 'trees',
  },
  // Kept for backwards compatibility with legacy records
  'growth-driver': {
    label: 'Growth Drivers',
    shortCode: 'G',
    color: '#5C3A28',
    softBg: '#F3EAE4',
    defaultIcon: 'compass',
  },
};

export const SCHEMATIC_VIEWBOX = {
  width: 960,
  height: 600,
} as const;

const DEMO_TIMESTAMP = '2026-12-29T00:00:00Z';

/**
 * Separated DEMO map artwork entity (`connectivity_maps`).
 * No custom artwork uploaded by default; viewer clearly marks this as Demo Illustration.
 */
export const SYLVAN_GROVE_DEMO_ARTWORK: ConnectivityArtwork = {
  id: 'art-sylvan-grove-demo',
  projectId: 'demo-sylvan-grove',
  name: 'Illustrative Corridor Schematic (Demo)',
  width: 960,
  height: 600,
  projectLabel: 'The Sylvan Grove (Demo)',
  siteLocationId: 'site-demo-sylvan-grove',
  projectPoint: { x: 0.46, y: 0.52 },
  primaryCorridorLabel: 'East Expressway (Demo)',
  secondaryCorridorLabel: 'Arterial Road (Demo)',
  ringRoadLabel: 'Outer Ring Arc (Demo)',
  showRegionalInset: true,
  isDemoData: true,
  updatedAt: DEMO_TIMESTAMP,
};

/**
 * Separated DEMO routes (`connectivity_routes`) stored purely as normalized 0..1 waypoints.
 * NEVER used to compute real-world distances.
 */
export const SYLVAN_GROVE_DEMO_ROUTES: readonly ConnectivityRoute[] = [
  {
    id: 'rt-sg-interchange',
    projectId: 'demo-sylvan-grove',
    name: 'Expressway Interchange Route',
    originSiteLocationId: 'site-demo-sylvan-grove',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.515, y: 0.52 },
      { x: 0.58, y: 0.51 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-rail',
    projectId: 'demo-sylvan-grove',
    name: 'Suburban Rail Route',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.545, y: 0.47 },
      { x: 0.635, y: 0.40 },
      { x: 0.72, y: 0.34 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-airport',
    projectId: 'demo-sylvan-grove',
    name: 'Airport Corridor Route',
    smoothing: 'smooth',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.428, y: 0.40 },
      { x: 0.402, y: 0.27 },
      { x: 0.38, y: 0.14 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-industrial',
    projectId: 'demo-sylvan-grove',
    name: 'East Industrial Route',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.58, y: 0.528 },
      { x: 0.70, y: 0.535 },
      { x: 0.80, y: 0.54 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-tech',
    projectId: 'demo-sylvan-grove',
    name: 'Technology Zone Route',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.36, y: 0.498 },
      { x: 0.26, y: 0.476 },
      { x: 0.17, y: 0.456 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-school',
    projectId: 'demo-sylvan-grove',
    name: 'Day School Route',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.425, y: 0.605 },
      { x: 0.382, y: 0.675 },
      { x: 0.34, y: 0.72 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-university',
    projectId: 'demo-sylvan-grove',
    name: 'University Campus Route',
    smoothing: 'smooth',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.52, y: 0.59 },
      { x: 0.595, y: 0.675 },
      { x: 0.665, y: 0.745 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-hospital',
    projectId: 'demo-sylvan-grove',
    name: 'Multi-Speciality Hospital Route',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.38, y: 0.42 },
      { x: 0.305, y: 0.335 },
      { x: 0.23, y: 0.27 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-retail',
    projectId: 'demo-sylvan-grove',
    name: 'Retail Arcade Route',
    smoothing: 'balanced',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.485, y: 0.60 },
      { x: 0.512, y: 0.68 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'rt-sg-recreation',
    projectId: 'demo-sylvan-grove',
    name: 'Botanical Reserve Route',
    smoothing: 'smooth',
    colorToken: 'copper',
    waypoints: [
      { x: 0.46, y: 0.52 },
      { x: 0.555, y: 0.45 },
      { x: 0.69, y: 0.365 },
      { x: 0.835, y: 0.22 },
    ],
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
];

/**
 * Separated DEMO destinations (`connectivity_destinations`).
 * All distances and drive times are explicitly illustrative demo placeholders.
 */
export const SYLVAN_GROVE_DEMO_DESTINATIONS: readonly ConnectivityDestination[] = [
  {
    id: 'site-demo-sylvan-grove',
    projectId: 'demo-sylvan-grove',
    pinType: 'site_location',
    name: 'The Sylvan Grove (Demo)',
    category: 'connectivity',
    icon: 'map-pin',
    position: { x: 0.46, y: 0.52 },
    distanceVerified: false,
    description: 'Primary project site location anchor. All destinations and routes originate here.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-1',
    projectId: 'demo-sylvan-grove',
    name: 'Expressway Interchange (Demo)',
    category: 'connectivity',
    icon: 'route',
    position: { x: 0.58, y: 0.51 },
    distanceKm: 1.8,
    driveTimeMinutes: 6,
    distanceVerified: false,
    routeId: 'rt-sg-interchange',
    description: 'Illustrative entry ramp onto the primary east–west expressway corridor.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-2',
    projectId: 'demo-sylvan-grove',
    name: 'Suburban Rail Station (Demo)',
    category: 'connectivity',
    icon: 'train',
    position: { x: 0.72, y: 0.34 },
    distanceKm: 4.5,
    driveTimeMinutes: 12,
    distanceVerified: false,
    routeId: 'rt-sg-rail',
    description: 'Illustrative commuter rail terminal along the north-eastern collector road.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-3',
    projectId: 'demo-sylvan-grove',
    name: 'Airport Corridor Link (Demo)',
    category: 'connectivity',
    icon: 'plane',
    position: { x: 0.38, y: 0.14 },
    distanceKm: 42,
    driveTimeMinutes: 55,
    distanceVerified: false,
    routeId: 'rt-sg-airport',
    description: 'Illustrative northern expressway link representing airport transit.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-4',
    projectId: 'demo-sylvan-grove',
    name: 'East Industrial Park (Demo)',
    category: 'employment',
    icon: 'factory',
    position: { x: 0.80, y: 0.54 },
    distanceKm: 6.2,
    driveTimeMinutes: 14,
    distanceVerified: false,
    routeId: 'rt-sg-industrial',
    description: 'Illustrative manufacturing & logistics cluster along the east corridor.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-5',
    projectId: 'demo-sylvan-grove',
    name: 'Technology Business Zone (Demo)',
    category: 'employment',
    icon: 'briefcase',
    position: { x: 0.17, y: 0.456 },
    distanceKm: 24,
    driveTimeMinutes: 42,
    distanceVerified: false,
    routeId: 'rt-sg-tech',
    description: 'Illustrative western IT & office hub reached via the arterial corridor.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-6',
    projectId: 'demo-sylvan-grove',
    name: 'International Day School (Demo)',
    category: 'education',
    icon: 'graduation-cap',
    position: { x: 0.34, y: 0.72 },
    distanceKm: 5.0,
    driveTimeMinutes: 13,
    distanceVerified: false,
    routeId: 'rt-sg-school',
    description: 'Illustrative K–12 campus positioned beside the southern garden loop.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-7',
    projectId: 'demo-sylvan-grove',
    name: 'Engineering University Campus (Demo)',
    category: 'education',
    icon: 'landmark',
    position: { x: 0.665, y: 0.745 },
    distanceKm: 9.4,
    driveTimeMinutes: 20,
    distanceVerified: false,
    routeId: 'rt-sg-university',
    description: 'Illustrative university precinct along the south-eastern arterial branch.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-8',
    projectId: 'demo-sylvan-grove',
    name: 'Multi-Speciality Hospital (Demo)',
    category: 'healthcare',
    icon: 'hospital',
    position: { x: 0.23, y: 0.27 },
    distanceKm: 7.5,
    driveTimeMinutes: 18,
    distanceVerified: false,
    routeId: 'rt-sg-hospital',
    description: 'Illustrative tertiary healthcare campus near the northern ring arc.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-9',
    projectId: 'demo-sylvan-grove',
    name: 'Neighbourhood Retail Arcade (Demo)',
    category: 'retail',
    icon: 'shopping-bag',
    position: { x: 0.512, y: 0.68 },
    distanceKm: 3.8,
    driveTimeMinutes: 10,
    distanceVerified: false,
    routeId: 'rt-sg-retail',
    description: 'Illustrative daily-needs retail promenade south of the central junction.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: 'lm-10',
    projectId: 'demo-sylvan-grove',
    name: 'Botanical Reserve & Lake (Demo)',
    category: 'recreation',
    icon: 'trees',
    position: { x: 0.835, y: 0.22 },
    distanceKm: 11.2,
    driveTimeMinutes: 22,
    distanceVerified: false,
    routeId: 'rt-sg-recreation',
    description: 'Illustrative green reserve and walking loop at the outer ring edge.',
    isDemoData: true,
    updatedAt: DEMO_TIMESTAMP,
  },
];

export const SYLVAN_GROVE_STUDIO_DOCUMENT: ConnectivityStudioDocument = {
  version: 1,
  artwork: SYLVAN_GROVE_DEMO_ARTWORK,
  destinations: SYLVAN_GROVE_DEMO_DESTINATIONS,
  routes: SYLVAN_GROVE_DEMO_ROUTES,
};

/** Backwards-compatible exports for existing microsite code. */
export const SYLVAN_GROVE_CONNECTIVITY_MAP: ConnectivityMapConfig = {
  viewBoxWidth: SYLVAN_GROVE_DEMO_ARTWORK.width,
  viewBoxHeight: SYLVAN_GROVE_DEMO_ARTWORK.height,
  projectLabel: SYLVAN_GROVE_DEMO_ARTWORK.projectLabel,
  projectPoint: SYLVAN_GROVE_DEMO_ARTWORK.projectPoint,
  primaryCorridorLabel: SYLVAN_GROVE_DEMO_ARTWORK.primaryCorridorLabel ?? 'Primary Corridor (Demo)',
  secondaryCorridorLabel: SYLVAN_GROVE_DEMO_ARTWORK.secondaryCorridorLabel ?? 'Arterial Road (Demo)',
  ringRoadLabel: SYLVAN_GROVE_DEMO_ARTWORK.ringRoadLabel ?? 'Ring Arc (Demo)',
  showRegionalInset: SYLVAN_GROVE_DEMO_ARTWORK.showRegionalInset,
  isDemoData: true,
};

export function studioDocumentToLandmarks(doc: ConnectivityStudioDocument): LocationLandmark[] {
  const sitePin =
    doc.destinations.find((d) => d.pinType === 'site_location') ??
    (doc.artwork.siteLocationId
      ? doc.destinations.find((d) => d.id === doc.artwork.siteLocationId)
      : undefined);

  const routeMap = new Map(doc.routes.map((r) => [r.id, r]));
  const routeByDestinationId = new Map<string, ConnectivityRoute>();
  for (const route of doc.routes) {
    if (route.destinationId && !routeByDestinationId.has(route.destinationId)) {
      routeByDestinationId.set(route.destinationId, route);
    }
  }

  // Strictly EXCLUDE the primary `site_location` pin from ordinary external destination lists & category totals.
  return doc.destinations
    .filter((dest) => dest.pinType !== 'site_location' && (!sitePin || dest.id !== sitePin.id))
    .map((dest) => {
      const explicitRoute = dest.routeId ? routeMap.get(dest.routeId) : undefined;
      const inverseRoute = !explicitRoute ? routeByDestinationId.get(dest.id) : undefined;
      const route = explicitRoute ?? inverseRoute;

      const routeStatus: LocationLandmark['routeStatus'] = route
        ? route.waypoints.length >= 2
          ? 'linked'
          : 'insufficient'
        : dest.routeId
          ? 'missing'
          : 'unlinked';

      return {
        id: dest.id,
        projectId: dest.projectId,
        pinType: 'destination',
        name: dest.name,
        category: dest.category,
        description: dest.description,
        icon: dest.icon,
        distanceKm: dest.distanceKm,
        driveTimeMinutes: dest.driveTimeMinutes,
        distanceVerified: dest.distanceVerified,
        routeId: route?.id ?? dest.routeId,
        routeName: route?.name,
        originSiteLocationId: route?.originSiteLocationId ?? sitePin?.id ?? doc.artwork.siteLocationId,
        needsOriginReview: Boolean(route?.needsOriginReview),
        routeStatus,
        mapPosition: dest.position,
        routeWaypoints: route?.waypoints,
        routeSmoothing: route?.smoothing ?? 'balanced',
        routeSmoothingScale: route?.smoothingScale ?? 1,
      };
    });
}

export function studioDocumentToMapConfig(doc: ConnectivityStudioDocument): ConnectivityMapConfig {
  const sitePin =
    doc.destinations.find((d) => d.pinType === 'site_location') ??
    (doc.artwork.siteLocationId
      ? doc.destinations.find((d) => d.id === doc.artwork.siteLocationId)
      : undefined);

  return {
    viewBoxWidth: doc.artwork.width || SCHEMATIC_VIEWBOX.width,
    viewBoxHeight: doc.artwork.height || SCHEMATIC_VIEWBOX.height,
    projectLabel: sitePin?.name || doc.artwork.projectLabel,
    siteLocationId: sitePin?.id || doc.artwork.siteLocationId,
    projectPoint: sitePin?.position || doc.artwork.projectPoint,
    primaryCorridorLabel: doc.artwork.primaryCorridorLabel ?? 'Primary Expressway (Demo)',
    secondaryCorridorLabel: doc.artwork.secondaryCorridorLabel ?? 'Arterial Road (Demo)',
    ringRoadLabel: doc.artwork.ringRoadLabel ?? 'Ring Arc (Demo)',
    artworkUrl: doc.artwork.imageUrl,
    showRegionalInset: doc.artwork.showRegionalInset ?? true,
    isDemoData: doc.artwork.isDemoData,
  };
}

export const SYLVAN_GROVE_DEMO_LANDMARKS: readonly LocationLandmark[] =
  studioDocumentToLandmarks(SYLVAN_GROVE_STUDIO_DOCUMENT);

/**
 * Generates deterministic radial fallback points & waypoints for microsites without custom studio data.
 */
export function resolveLandmarkPosition(
  landmark: LocationLandmark,
  index: number,
  total: number,
  origin: { readonly x: number; readonly y: number },
): { x: number; y: number } {
  if (landmark.mapPosition) return landmark.mapPosition;
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 3;
  const rx = 0.29;
  const ry = 0.27;
  return {
    x: Math.min(0.88, Math.max(0.12, origin.x + Math.cos(angle) * rx)),
    y: Math.min(0.86, Math.max(0.14, origin.y + Math.sin(angle) * ry)),
  };
}

export function resolveRoutePath(
  landmark: LocationLandmark,
  originPx: { readonly x: number; readonly y: number },
  destPx: { readonly x: number; readonly y: number },
): string {
  if (landmark.routePath) return landmark.routePath;
  const midX = (originPx.x + destPx.x) / 2;
  const midY = (originPx.y + destPx.y) / 2;
  const curveOffset = (destPx.y - originPx.y) * 0.14;
  return `M ${originPx.x.toFixed(1)} ${originPx.y.toFixed(1)} Q ${(midX + curveOffset).toFixed(1)} ${(midY - 22).toFixed(1)} ${destPx.x.toFixed(1)} ${destPx.y.toFixed(1)}`;
}
