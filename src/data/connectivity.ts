import type { ConnectivityMapConfig, LandmarkCategory, LocationLandmark } from '@/types';

export interface LandmarkCategoryMeta {
  readonly label: string;
  readonly shortCode: string;
  readonly color: string;
  readonly softBg: string;
}

/**
 * Exact category labels and high-contrast WCAG AA+ cartographic hues aligned to brand palette.
 */
export const LANDMARK_CATEGORY_ORDER: readonly LandmarkCategory[] = [
  'connectivity',
  'employment',
  'education',
  'healthcare',
  'retail',
  'growth-driver',
];

export const LANDMARK_CATEGORY_META: Record<LandmarkCategory, LandmarkCategoryMeta> = {
  connectivity: {
    label: 'Connectivity',
    shortCode: 'C',
    color: '#1A3128',
    softBg: '#E6ECE9',
  },
  employment: {
    label: 'Industrial & Employment Hubs',
    shortCode: 'I',
    color: '#7B5822',
    softBg: '#F4ECDF',
  },
  education: {
    label: 'Education',
    shortCode: 'E',
    color: '#1F553E',
    softBg: '#E6F0EB',
  },
  healthcare: {
    label: 'Healthcare',
    shortCode: 'H',
    color: '#853129',
    softBg: '#F6E7E5',
  },
  retail: {
    label: 'Retail',
    shortCode: 'R',
    color: '#4B534D',
    softBg: '#ECEAE4',
  },
  'growth-driver': {
    label: 'Growth Drivers',
    shortCode: 'G',
    color: '#5C3A28',
    softBg: '#F3EAE4',
  },
};

export const SCHEMATIC_VIEWBOX = {
  width: 960,
  height: 600,
} as const;

/**
 * DEMO SCHEMATIC MAP CONFIG — Purely illustrative vector geography.
 * Zero real coordinates, road geometries, or actual travel times represented.
 */
export const SYLVAN_GROVE_CONNECTIVITY_MAP: ConnectivityMapConfig = {
  viewBoxWidth: 960,
  viewBoxHeight: 600,
  projectLabel: 'The Sylvan Grove (Demo)',
  projectPoint: { x: 0.46, y: 0.52 },
  primaryCorridorLabel: 'East Expressway (Demo)',
  secondaryCorridorLabel: 'Arterial Corridor (Demo)',
  ringRoadLabel: 'Outer Ring Arc (Demo)',
  isDemoData: true,
};

/**
 * Illustrative destination markers aligned strictly to the schematic SVG road network (960×600).
 * Project origin sits at (441.6, 312).
 */
export const SYLVAN_GROVE_DEMO_LANDMARKS: readonly LocationLandmark[] = [
  {
    id: 'lm-1',
    projectId: 'demo-sylvan-grove',
    name: 'Expressway Interchange (Demo)',
    category: 'connectivity',
    distanceKm: 1.8,
    driveTimeMinutes: 6,
    description: 'Illustrative expressway entry ramp along the primary east–west corridor.',
    mapPosition: { x: 0.58, y: 0.50 },
    routePath: 'M 442 312 C 478 312, 502 308, 557 300',
  },
  {
    id: 'lm-2',
    projectId: 'demo-sylvan-grove',
    name: 'Suburban Rail Station (Demo)',
    category: 'connectivity',
    distanceKm: 4.5,
    driveTimeMinutes: 12,
    description: 'Illustrative rail commuter stop north-east along the collector avenue.',
    mapPosition: { x: 0.72, y: 0.34 },
    routePath: 'M 442 312 C 490 310, 520 302, 560 284 C 610 262, 650 232, 691 204',
  },
  {
    id: 'lm-3',
    projectId: 'demo-sylvan-grove',
    name: 'Airport Corridor Link (Demo)',
    category: 'connectivity',
    distanceKm: 42,
    driveTimeMinutes: 55,
    description: 'Illustrative northern expressway link representing long-haul airport transit.',
    mapPosition: { x: 0.38, y: 0.14 },
    routePath: 'M 442 312 C 425 270, 412 230, 396 184 C 386 150, 376 118, 365 84',
  },
  {
    id: 'lm-4',
    projectId: 'demo-sylvan-grove',
    name: 'East Industrial Park (Demo)',
    category: 'employment',
    distanceKm: 6.2,
    driveTimeMinutes: 14,
    description: 'Illustrative manufacturing & logistics cluster east along the main highway.',
    mapPosition: { x: 0.80, y: 0.54 },
    routePath: 'M 442 312 C 520 312, 588 308, 660 314 C 708 318, 738 322, 768 324',
  },
  {
    id: 'lm-5',
    projectId: 'demo-sylvan-grove',
    name: 'Technology Business Zone (Demo)',
    category: 'employment',
    distanceKm: 24,
    driveTimeMinutes: 42,
    description: 'Illustrative western IT & office corridor connected via the arterial road.',
    mapPosition: { x: 0.17, y: 0.45 },
    routePath: 'M 442 312 C 378 308, 326 296, 260 282 C 222 274, 194 272, 163 270',
  },
  {
    id: 'lm-6',
    projectId: 'demo-sylvan-grove',
    name: 'International Day School (Demo)',
    category: 'education',
    distanceKm: 5.0,
    driveTimeMinutes: 13,
    description: 'Illustrative K–12 campus positioned near the southern garden loop.',
    mapPosition: { x: 0.34, y: 0.72 },
    routePath: 'M 442 312 C 424 356, 398 386, 368 412 C 350 424, 338 428, 326 432',
  },
  {
    id: 'lm-7',
    projectId: 'demo-sylvan-grove',
    name: 'Engineering University Campus (Demo)',
    category: 'education',
    distanceKm: 9.4,
    driveTimeMinutes: 20,
    description: 'Illustrative university precinct along the south-eastern arterial branch.',
    mapPosition: { x: 0.66, y: 0.75 },
    routePath: 'M 442 312 C 492 332, 540 368, 588 412 C 608 430, 622 442, 634 450',
  },
  {
    id: 'lm-8',
    projectId: 'demo-sylvan-grove',
    name: 'Multi-Speciality Hospital (Demo)',
    category: 'healthcare',
    distanceKm: 7.5,
    driveTimeMinutes: 18,
    description: 'Illustrative tertiary healthcare facility along the northern ring arc.',
    mapPosition: { x: 0.23, y: 0.27 },
    routePath: 'M 442 312 C 402 278, 356 236, 304 198 C 272 178, 246 168, 221 162',
  },
  {
    id: 'lm-9',
    projectId: 'demo-sylvan-grove',
    name: 'Neighbourhood Retail Arcade (Demo)',
    category: 'retail',
    distanceKm: 3.8,
    driveTimeMinutes: 10,
    description: 'Illustrative daily-needs retail promenade south of the central junction.',
    mapPosition: { x: 0.51, y: 0.68 },
    routePath: 'M 442 312 C 454 344, 470 374, 490 408',
  },
  {
    id: 'lm-10',
    projectId: 'demo-sylvan-grove',
    name: 'Planned Ring Road Extension (Demo)',
    category: 'growth-driver',
    distanceKm: 14,
    driveTimeMinutes: 25,
    description: 'Illustrative future infrastructure arc enhancing cross-corridor access.',
    mapPosition: { x: 0.84, y: 0.22 },
    routePath: 'M 442 312 C 504 282, 578 242, 650 198 C 708 164, 760 144, 806 132',
  },
];

/**
 * Generates deterministic radial fallback points & curved SVG route paths for projects
 * that don't specify bespoke schematic coordinates.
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
