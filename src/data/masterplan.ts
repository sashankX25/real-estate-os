import type {
  MarkerCategory,
  MarkerStatus,
  MasterplanInteractiveConfig,
  MasterplanMarker,
} from '@/types';
import masterplanRenderImg from '@/assets/images/masterplan_render_demo.webp';
import clubhouseLoungeImg from '@/assets/images/amenity_clubhouse_lounge.webp';
import editorialShowcaseImg from '@/assets/images/editorial_showcase.webp';
import amphitheatreImg from '@/assets/images/amenity_amphitheatre.webp';
import parkTrailImg from '@/assets/images/amenity_park_trail.webp';
import projectVillasImg from '@/assets/images/project_villas.webp';
import heroEstateImg from '@/assets/images/hero_estate.webp';
import projectApartmentsImg from '@/assets/images/project_apartments.webp';

export interface MarkerCategoryStyle {
  readonly label: string;
  readonly shortCode: string;
  readonly color: string;
  readonly bgColor: string;
  readonly ringColor: string;
}

/**
 * Accessible high-contrast category palette harmonized with forest green, warm ivory, and antique bronze.
 */
export const MARKER_CATEGORY_META: Record<MarkerCategory, MarkerCategoryStyle> = {
  entrance: {
    label: 'Entrance',
    shortCode: 'E',
    color: '#1A3128',
    bgColor: '#E6ECE9',
    ringColor: '#FAF8F4',
  },
  clubhouse: {
    label: 'Clubhouse',
    shortCode: 'C',
    color: '#7B5822',
    bgColor: '#F4ECDF',
    ringColor: '#FAF8F4',
  },
  amenities: {
    label: 'Amenities',
    shortCode: 'A',
    color: '#1F553E',
    bgColor: '#E6F0EB',
    ringColor: '#FAF8F4',
  },
  villas: {
    label: 'Villas',
    shortCode: 'V',
    color: '#3D4F46',
    bgColor: '#E8ECEA',
    ringColor: '#FAF8F4',
  },
  towers: {
    label: 'Towers',
    shortCode: 'T',
    color: '#5C3A28',
    bgColor: '#F3EAE4',
    ringColor: '#FAF8F4',
  },
  facilities: {
    label: 'Facilities',
    shortCode: 'F',
    color: '#434B46',
    bgColor: '#EAEBE9',
    ringColor: '#FAF8F4',
  },
};

export const MARKER_STATUS_META: Record<
  MarkerStatus,
  { readonly label: string; readonly tone: 'available' | 'reserved' | 'sold' | 'accent' | 'brand' }
> = {
  available: { label: 'Available', tone: 'available' },
  reserved: { label: 'Reserved', tone: 'reserved' },
  sold: { label: 'Sold', tone: 'sold' },
  planned: { label: 'Planned', tone: 'accent' },
  open: { label: 'Open Access', tone: 'brand' },
};

export const MARKER_CATEGORIES = Object.keys(MARKER_CATEGORY_META) as readonly MarkerCategory[];

const CUSTOM_CATEGORY_PALETTE: readonly string[] = [
  '#2E5A4C', // deep botanical sage
  '#6E4E2E', // warm umber bronze
  '#4A5D6E', // slate blue-grey
  '#6B4440', // muted terracotta
  '#4E5D3D', // olive moss
  '#5A4B5C', // plum stone
];

export function normalizeCategorySlug(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * Returns a stable category key for filters/legends/counts:
 * - Predefined key (e.g. 'clubhouse') when no custom label is set.
 * - 'custom:<slug>' when a customCategoryLabel is present.
 */
export function getMarkerCategoryKey(
  marker: Pick<MasterplanMarker, 'category' | 'customCategoryLabel'>,
): string {
  const custom = marker.customCategoryLabel?.trim();
  if (custom) {
    const slug = normalizeCategorySlug(custom);
    if (slug) return `custom:${slug}`;
  }
  return marker.category;
}

export function getMarkerCategoryMeta(
  categoryKey: string,
  customLabel?: string,
): MarkerCategoryStyle {
  if (categoryKey in MARKER_CATEGORY_META) {
    return MARKER_CATEGORY_META[categoryKey as MarkerCategory];
  }
  const cleanLabel =
    customLabel?.trim() ||
    categoryKey
      .replace(/^custom:/, '')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase()) ||
    'Custom';
  const color = CUSTOM_CATEGORY_PALETTE[hashString(cleanLabel.toLowerCase()) % CUSTOM_CATEGORY_PALETTE.length];
  return {
    label: cleanLabel,
    shortCode: cleanLabel.charAt(0).toUpperCase() || 'M',
    color,
    bgColor: '#EFECE5',
    ringColor: '#FAF8F4',
  };
}

export function getMarkerCategoryStyle(
  marker: Pick<MasterplanMarker, 'category' | 'customCategoryLabel'>,
): MarkerCategoryStyle {
  return getMarkerCategoryMeta(getMarkerCategoryKey(marker), marker.customCategoryLabel);
}

/**
 * DEMO MARKERS — Fictional illustrative markers normalized (0..1) to masterplan_render_demo.webp.
 * Positions remain accurate across desktop, tablet, mobile, and zoom states.
 */
export const SYLVAN_GROVE_DEMO_MARKERS: readonly MasterplanMarker[] = [
  {
    id: 'sg-m-entrance',
    code: 'E1',
    title: 'Grand Arrival Pavilion',
    category: 'entrance',
    status: 'open',
    x: 0.625,
    y: 0.875,
    phaseLabel: 'Phase I · Demo',
    description:
      'Symmetrical arrival roundabout framed by shaded stone gatehouse, visitor bays, and security check-in.',
    imageUrl: heroEstateImg,
    imageAlt: 'Shaded estate arrival pavilion in warm stone and dark timber at dusk',
  },
  {
    id: 'sg-m-park',
    code: 'A1',
    title: 'Central Amphitheatre Park',
    category: 'amenities',
    status: 'open',
    x: 0.482,
    y: 0.495,
    areaLabel: '2.4 Acres (Demo)',
    phaseLabel: 'Central Spine',
    description:
      'Circular radial lawn hosting stepped sandstone seating, native shade trees, and quiet evening walking paths.',
    imageUrl: amphitheatreImg,
    imageAlt: 'Curved sandstone open-air community amphitheatre surrounded by bamboo',
  },
  {
    id: 'sg-m-clubhouse',
    code: 'C1',
    title: 'The Canopy Clubhouse',
    category: 'clubhouse',
    status: 'open',
    x: 0.648,
    y: 0.495,
    areaLabel: '18,000 sq.ft (Demo)',
    phaseLabel: 'Central Spine',
    description:
      'Double-height travertine lounge, lap pool deck, private dining terrace, and wellness studios overlooking the central court.',
    imageUrl: clubhouseLoungeImg,
    imageAlt: 'Double-height travertine clubhouse lounge overlooking tropical greenery',
  },
  {
    id: 'sg-m-pool',
    code: 'A2',
    title: 'Horizon Pool Court',
    category: 'amenities',
    status: 'open',
    x: 0.625,
    y: 0.445,
    phaseLabel: 'Clubhouse Deck',
    description:
      'Sun-drenched sandstone pool deck shaded by teak pergolas looking across landscaped green courts.',
    imageUrl: editorialShowcaseImg,
    imageAlt: 'Infinity pool and sandstone deck overlooking lush meadows at sunset',
  },
  {
    id: 'sg-m-trail',
    code: 'A3',
    title: 'West Canopy Promenade',
    category: 'amenities',
    status: 'open',
    x: 0.258,
    y: 0.505,
    phaseLabel: 'Perimeter Loop',
    description:
      'Shaded granite walking and cycling loop weaving through pocket gardens and flowering rain trees.',
    imageUrl: parkTrailImg,
    imageAlt: 'Curved granite pedestrian walking trail beneath flowering trees',
  },
  {
    id: 'sg-m-villas-nw',
    code: 'V1',
    title: 'Northwest Courtyard Precinct',
    category: 'villas',
    status: 'available',
    x: 0.268,
    y: 0.285,
    areaLabel: '1,800–2,400 sq.ft (Demo)',
    phaseLabel: 'Phase I · Demo',
    description:
      'Quiet northern residential block lined with mature avenue trees and direct access to the perimeter trail.',
    imageUrl: projectVillasImg,
    imageAlt: 'Limestone courtyard villa exterior with frangipani tree',
  },
  {
    id: 'sg-m-villas-ne',
    code: 'V2',
    title: 'Northeast Meadow Plots',
    category: 'villas',
    status: 'reserved',
    x: 0.778,
    y: 0.285,
    areaLabel: '2,000–2,600 sq.ft (Demo)',
    phaseLabel: 'Phase I · Demo',
    description:
      'Corner-oriented villa plots adjacent to the eastern green buffer and morning walking paths.',
    imageUrl: projectVillasImg,
    imageAlt: 'Contemporary courtyard villa terrace',
  },
  {
    id: 'sg-m-villas-sw',
    code: 'V3',
    title: 'Southwest Garden Cluster',
    category: 'villas',
    status: 'sold',
    x: 0.228,
    y: 0.72,
    areaLabel: '1,500–2,000 sq.ft (Demo)',
    phaseLabel: 'Phase I · Demo',
    description:
      'Sold-out illustrative cluster showcasing how completed residential zones appear on the interactive legend.',
  },
  {
    id: 'sg-m-tower-se',
    code: 'T1',
    title: 'Boutique Terrace Suites (Concept)',
    category: 'towers',
    status: 'planned',
    x: 0.785,
    y: 0.685,
    areaLabel: '5 Storeys (Demo)',
    phaseLabel: 'Future Phase · Demo',
    description:
      'Illustrative future low-rise apartment precinct reserved to demonstrate tower-category markers inside the viewer.',
    imageUrl: projectApartmentsImg,
    imageAlt: 'Refined mid-rise concrete and bronze residential building',
  },
  {
    id: 'sg-m-facility-n',
    code: 'F1',
    title: 'North Service & Water Reserve',
    category: 'facilities',
    status: 'open',
    x: 0.492,
    y: 0.145,
    phaseLabel: 'Utilities · Demo',
    description:
      'Dedicated northern service access supporting rainwater storage sumps, maintenance yard, and estate utility routing.',
  },
  {
    id: 'sg-m-facility-e',
    code: 'F2',
    title: 'Visitor Parking & EV Bays',
    category: 'facilities',
    status: 'open',
    x: 0.665,
    y: 0.355,
    phaseLabel: 'Clubhouse Zone',
    description:
      'Shaded surface visitor parking bay cluster positioned cleanly off the main avenue with EV conduit readiness.',
  },
  {
    id: 'sg-m-entry-w',
    code: 'E2',
    title: 'West Green Buffer Gate',
    category: 'entrance',
    status: 'planned',
    x: 0.115,
    y: 0.495,
    phaseLabel: 'Secondary Access',
    description:
      'Planned pedestrian and controlled emergency entry linking to the outer green belt.',
  },
];

export const SYLVAN_GROVE_INTERACTIVE_MASTERPLAN: MasterplanInteractiveConfig = {
  id: 'mp-sylvan-grove',
  projectId: 'demo-sylvan-grove',
  title: 'Interactive Estate Masterplan',
  subtitle:
    'Pan, zoom, filter by category, and select any SVG marker to inspect precinct details. All positions and labels are fictional demo data.',
  imageUrl: masterplanRenderImg,
  imageAlt: 'Top-down architectural watercolor masterplan illustration of a plotted gated estate',
  imageWidth: 1344,
  imageHeight: 756,
  downloadUrl: '/downloads/the-meadows-masterplan-demo.webp',
  downloadFileName: 'sylvan-grove-masterplan-demo.webp',
  downloadLabel: 'Download Concept Plan (WebP)',
  markers: SYLVAN_GROVE_DEMO_MARKERS,
  notes: [
    'All markers, areas, and statuses are fictional demo data — not an approved municipal layout.',
    'Drag to pan, scroll or use +/− to zoom, and click markers (or Tab + Enter) to inspect.',
  ],
  isDemoData: true,
};

export const MEADOWS_INTERACTIVE_MASTERPLAN: MasterplanInteractiveConfig = {
  ...SYLVAN_GROVE_INTERACTIVE_MASTERPLAN,
  id: 'mp-the-meadows',
  projectId: 'demo-the-meadows',
  title: 'Interactive Meadows Masterplan',
  subtitle:
    'Reusable interactive viewer rendering illustrative SVG markers over the concept estate plan.',
  downloadFileName: 'the-meadows-masterplan-demo.webp',
  markers: SYLVAN_GROVE_DEMO_MARKERS.slice(0, 8),
};
