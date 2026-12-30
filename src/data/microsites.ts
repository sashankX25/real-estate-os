import type { ProjectRecord } from '@/types';
import { DEMO_PROJECTS } from './corporate';
import heroEstateImg from '@/assets/images/hero_estate.webp';
import philosophyCourtyardImg from '@/assets/images/philosophy_courtyard.webp';
import editorialShowcaseImg from '@/assets/images/editorial_showcase.webp';
import projectPlottedImg from '@/assets/images/project_plotted.webp';
import projectVillasImg from '@/assets/images/project_villas.webp';
import projectApartmentsImg from '@/assets/images/project_apartments.webp';
import projectCommercialImg from '@/assets/images/project_commercial.webp';
import masterplanRenderImg from '@/assets/images/masterplan_render_demo.webp';
import clubhouseLoungeImg from '@/assets/images/amenity_clubhouse_lounge.webp';
import parkTrailImg from '@/assets/images/amenity_park_trail.webp';
import amphitheatreImg from '@/assets/images/amenity_amphitheatre.webp';
import {
  MEADOWS_INTERACTIVE_MASTERPLAN,
  SYLVAN_GROVE_INTERACTIVE_MASTERPLAN,
} from './masterplan';
import {
  SYLVAN_GROVE_CONNECTIVITY_MAP,
  SYLVAN_GROVE_DEMO_LANDMARKS,
} from './connectivity';

/**
 * FLAGSHIP FICTIONAL DEMO PROJECT — Phase 2.
 * All copy, specs, metrics, RERA placeholders, and landmark times are purely fictional demo data.
 * No real coordinates, pricing guarantees, or project registrations are represented.
 */
export const DEMO_FLAGSHIP_PROJECT: ProjectRecord = {
  id: 'demo-sylvan-grove',
  slug: 'sylvan-grove-estates',
  name: 'The Sylvan Grove',
  subtitle: 'A fictional plotted sanctuary composed around mature canopy, stone courts, and concealed infrastructure.',
  summary:
    'The Sylvan Grove is a fictional demonstration project showcasing the reusable Real Estate OS microsite template. It illustrates how plotted developments present land philosophy, amenities, layered specifications, gallery media, connectivity, and static masterplan previews purely from typed data.',
  overviewParagraphs: [
    'Conceived across an illustrative 34-acre parcel in a fictional eastern green corridor, The Sylvan Grove demonstrates low-density estate planning where internal roads, underground utility trenches, and native tree belts precede residential plotting.',
    'Every specification, travel time, and layout illustration on this page is clearly labelled demo data designed for architectural review prior to connecting live CMS records in later phases.',
  ],
  category: 'plotted-development',
  status: 'ongoing',
  locationLabel: 'Fictional East Corridor · Demo Location',
  startingPriceDisplay: 'From ₹46L (Demo)',
  pricePerSqFtDisplay: '~₹3,900 / sq.ft (Demo)',
  totalAreaDisplay: '34 Acres · Demo',
  unitCount: 380,
  featured: true,
  registrations: [
    { label: 'Demo RERA Placeholder', reraNumber: 'DEMO-NO-REAL-REGISTRATION-SG01' },
  ],
  theme: {
    primaryColor: '#1A3128',
    accentColor: '#7B5822',
    surfaceColor: '#FAF8F4',
  },
  heroMedia: {
    id: 'sg-hero',
    url: heroEstateImg,
    alt: 'Shaded estate arrival pavilion in warm stone and dark timber surrounded by mature trees at dusk',
    width: 1344,
    height: 756,
    kind: 'image',
  },
  gallery: [
    {
      id: 'sg-g1',
      url: projectPlottedImg,
      alt: 'Aerial perspective of landscaped plotted community avenues and central clubhouse',
      caption: 'Aerial Layout Overview · Demo Visual',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'sg-g2',
      url: editorialShowcaseImg,
      alt: 'Clubhouse infinity pool and sandstone deck overlooking green meadows at sunset',
      caption: 'Clubhouse Pool Deck · Demo Visual',
      width: 1344,
      height: 756,
      kind: 'image',
    },
    {
      id: 'sg-g3',
      url: clubhouseLoungeImg,
      alt: 'Double-height travertine clubhouse lounge opening onto lush tropical foliage',
      caption: 'Double-Height Residents Lounge · Demo Visual',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'sg-g4',
      url: parkTrailImg,
      alt: 'Curved granite pedestrian walking trail under flowering canopy trees',
      caption: 'Shaded Canopy Promenade · Demo Visual',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'sg-g5',
      url: amphitheatreImg,
      alt: 'Curved sandstone open-air amphitheatre set into a manicured green lawn',
      caption: 'Open-Air Stone Amphitheatre · Demo Visual',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'sg-g6',
      url: philosophyCourtyardImg,
      alt: 'Minimalist warm limestone courtyard with teak louvres and reflecting basin',
      caption: 'Arrival Courtyard Study · Demo Visual',
      width: 1152,
      height: 864,
      kind: 'image',
    },
  ],
  highlights: [
    { id: 'sg-h1', label: 'Estate Area', value: '34 Acres', note: 'Illustrative demo figure' },
    { id: 'sg-h2', label: 'Plot Inventory', value: '380 Plots', note: 'Illustrative demo figure' },
    { id: 'sg-h3', label: 'Open Canopy', value: '44% Green', note: 'Illustrative demo figure' },
    { id: 'sg-h4', label: 'Plot Formats', value: '1,200–2,400 sq.ft', note: 'Illustrative demo figure' },
  ],
  highlightsSection: {
    eyebrow: 'Project Highlights',
    headline: 'An estate shaped by canopy, stone, and quiet scale.',
    introduction:
      'Conceived across an illustrative 34-acre parcel in a fictional eastern green corridor, The Sylvan Grove balances low-density plotted living with mature tree belts and concealed infrastructure.',
    description:
      'All copy, highlights, metrics, and visual plates are data-driven demo placeholders structured for direct CMS editing in upcoming phases.',
    locationLabel: 'Fictional East Corridor · Demo Location',
    demoLabel: 'Demo Data',
    highlights: [
      { id: 'sg-hl1', label: 'Plot Formats', value: '1,200–2,400 sq.ft' },
      { id: 'sg-hl2', label: 'Green Cover', value: '44% Open Canopy' },
      { id: 'sg-hl3', label: 'Clubhouse', value: '18,000 sq.ft Pavilion' },
      { id: 'sg-hl4', label: 'Infrastructure', value: 'Buried Utilities' },
    ],
    stats: [
      { id: 'sg-hs1', target: 34, suffix: '', label: 'Acres Planned' },
      { id: 'sg-hs2', target: 380, suffix: '', label: 'Serviced Plots' },
      { id: 'sg-hs3', target: 6, prefix: '0', suffix: '', label: 'Pocket Parks' },
      { id: 'sg-hs4', target: 600, suffix: '+', label: 'Avenue Trees' },
    ],
    cta: { label: 'Enquire Now', href: '#enquire' },
  },
  stats: [
    { id: 'sg-s1', target: 34, suffix: '', label: 'Acres Planned', detail: 'Demo Data' },
    { id: 'sg-s2', target: 380, suffix: '', label: 'Serviced Plots', detail: 'Demo Data' },
    { id: 'sg-s3', target: 6, prefix: '0', suffix: '', label: 'Pocket Parks', detail: 'Demo Data' },
    { id: 'sg-s4', target: 600, suffix: '+', label: 'Avenue Trees', detail: 'Demo Data' },
  ],
  showcase: {
    eyebrow: 'Architectural Character',
    headline: 'Engineered beneath the surface, calm above it.',
    body: 'Wide pedestrian-first streets, buried electrical and stormwater corridors, and timeless sandstone civic spaces frame every plot without visual clutter.',
    image: {
      id: 'sg-showcase',
      url: editorialShowcaseImg,
      alt: 'Warm sandstone clubhouse infinity pool looking over green meadows at dusk',
      width: 1344,
      height: 756,
      kind: 'image',
    },
    callouts: [
      { id: 'sc-1', label: 'Street Design', value: '12m & 9m tree-lined avenues (Demo)' },
      { id: 'sc-2', label: 'Drainage', value: 'Recharge basins & box drains (Demo)' },
      { id: 'sc-3', label: 'Lighting', value: 'Dark-sky LED bollards (Demo)' },
    ],
  },
  amenitiesSection: {
    eyebrow: 'Amenities & Shared Spaces',
    headline: 'Composed for unhurried daily rituals.',
    subtitle: 'Clubhouse, wellness, and curated gathering spaces.',
    description:
      'Every shared pavilion and landscaped terrace is calibrated for daily ease — balancing warm natural stone, generous volume, and effortless indoor-outdoor flow.',
    ctaLabel: 'Book a Site Visit',
    ctaHref: '#enquire',
  },
  amenities: [
    {
      id: 'sg-a1',
      name: 'Double-Height Lounge',
      category: 'Clubhouse',
      description: 'Travertine-lined reading and gathering hall framed by full-height garden glazing.',
      focalPoint: '50% 48%',
      order: 0,
      media: {
        id: 'sg-a1-img',
        url: clubhouseLoungeImg,
        alt: 'Double-height travertine lounge overlooking tropical gardens',
        width: 1152,
        height: 864,
        kind: 'image',
      },
    },
    {
      id: 'sg-a2',
      name: 'Horizon Pool Deck',
      category: 'Wellness',
      description: 'Temperature-moderated lap pool with teak pergola loungers facing the meadow belt.',
      focalPoint: '50% 54%',
      order: 1,
      media: {
        id: 'sg-a2-img',
        url: editorialShowcaseImg,
        alt: 'Infinity pool overlooking green meadows at golden hour',
        width: 1344,
        height: 756,
        kind: 'image',
      },
    },
    {
      id: 'sg-a3',
      name: 'Canopy Walking Trail',
      category: 'Landscape',
      description: 'Continuous shaded granite walking and cycling loop weaving through native planting.',
      focalPoint: '50% 46%',
      order: 2,
      media: {
        id: 'sg-a3-img',
        url: parkTrailImg,
        alt: 'Granite pedestrian trail beneath flowering rain trees',
        width: 1152,
        height: 864,
        kind: 'image',
      },
    },
    {
      id: 'sg-a4',
      name: 'Sandstone Amphitheatre',
      category: 'Community',
      description: 'Stepped open-air gathering lawn designed for acoustic evenings and neighbourhood events.',
      focalPoint: '50% 58%',
      order: 3,
      media: {
        id: 'sg-a4-img',
        url: amphitheatreImg,
        alt: 'Curved sandstone open-air amphitheatre set into a lawn',
        width: 1152,
        height: 864,
        kind: 'image',
      },
    },
    {
      id: 'sg-a5',
      name: 'Arrival Pavilion Court',
      category: 'Entry Experience',
      description: 'Shaded water court and timber arrival gallery welcoming residents and guests.',
      focalPoint: '50% 44%',
      order: 4,
      media: {
        id: 'sg-a5-img',
        url: philosophyCourtyardImg,
        alt: 'Minimalist limestone courtyard with reflecting basin',
        width: 1152,
        height: 864,
        kind: 'image',
      },
    },
  ],
  environmentSection: {
    eyebrow: 'Environment & Landscape',
    headline: 'Rooted in quiet canopy and living ground.',
    subtitle: 'Native flora, water courts, and unhurried outdoor realms.',
    description:
      'Designed so mature greenery, dappled stone paths, and shaded community lawns set the pace of daily life across every season.',
    ctaLabel: 'Explore the Masterplan',
    ctaHref: '#masterplan',
    slides: [
      {
        id: 'sg-env-1',
        name: 'Shaded Canopy Promenade',
        category: 'Green Corridor',
        description: 'Flowering rain trees arc over curved granite trails built for calm morning walks.',
        focalPoint: '50% 42%',
        order: 0,
        media: {
          id: 'sg-env-1-img',
          url: parkTrailImg,
          alt: 'Shaded granite pedestrian walking trail under flowering canopy trees',
          width: 1152,
          height: 864,
          kind: 'image',
        },
      },
      {
        id: 'sg-env-2',
        name: 'Still Water Courtyard',
        category: 'Microclimate',
        description: 'Limestone reflecting basins and timber louvres cool the air naturally at arrival.',
        focalPoint: '50% 50%',
        order: 1,
        media: {
          id: 'sg-env-2-img',
          url: philosophyCourtyardImg,
          alt: 'Minimalist warm limestone courtyard with teak louvres and reflecting basin',
          width: 1152,
          height: 864,
          kind: 'image',
        },
      },
      {
        id: 'sg-env-3',
        name: 'Open-Air Gathering Lawn',
        category: 'Community Living',
        description: 'Manicured turf terraces framed by curved sandstone seating for dusk gatherings.',
        focalPoint: '50% 60%',
        order: 2,
        media: {
          id: 'sg-env-3-img',
          url: amphitheatreImg,
          alt: 'Curved sandstone open-air amphitheatre set into a manicured green lawn',
          width: 1152,
          height: 864,
          kind: 'image',
        },
      },
      {
        id: 'sg-env-4',
        name: 'Low-Density Tree Avenues',
        category: 'Masterplan Ecology',
        description: 'Wide internal belts preserve open sky, natural drainage, and generous green setbacks.',
        focalPoint: '50% 48%',
        order: 3,
        media: {
          id: 'sg-env-4-img',
          url: projectPlottedImg,
          alt: 'Aerial perspective of landscaped plotted community avenues and central clubhouse',
          width: 1152,
          height: 864,
          kind: 'image',
        },
      },
      {
        id: 'sg-env-5',
        name: 'Meadow Edge Pavilion',
        category: 'Golden Hour',
        description: 'Where warm architectural stone meets uninterrupted meadow views at sunset.',
        focalPoint: '50% 52%',
        order: 4,
        media: {
          id: 'sg-env-5-img',
          url: editorialShowcaseImg,
          alt: 'Clubhouse infinity pool and sandstone deck overlooking green meadows at sunset',
          width: 1344,
          height: 756,
          kind: 'image',
        },
      },
    ],
  },
  specifications: [
    {
      id: 'sp-1',
      layer: 'surface',
      title: 'RCC Internal Carriageways',
      summary: 'Brushed concrete avenues designed for durability, low glare, and clean stormwater runoff.',
    },
    {
      id: 'sp-2',
      layer: 'surface',
      title: 'Dedicated Footpaths & Planting Strips',
      summary: 'Continuous patterned walkways bordered by shade trees and native groundcover.',
    },
    {
      id: 'sp-3',
      layer: 'surface',
      title: 'Low-Glare LED Street Lighting',
      summary: 'Energy-efficient bollard and avenue fixtures calibrated for calm night-time ambience.',
    },
    {
      id: 'sp-4',
      layer: 'underground',
      title: 'Concealed Power Cabling',
      summary: 'Underground feeder conduits removing overhead wires across the entire estate.',
    },
    {
      id: 'sp-5',
      layer: 'underground',
      title: 'Kerb-Side Stormwater Drains',
      summary: 'Box drains guiding monsoon runoff into percolation and recharge pits.',
    },
    {
      id: 'sp-6',
      layer: 'underground',
      title: 'Underground Sewage Network (UGD)',
      summary: 'Sealed lines routed to a planned estate sewage treatment plant for landscape reuse.',
    },
    {
      id: 'sp-7',
      layer: 'utilities',
      title: 'Direct Water Supply Headers',
      summary: 'Pressurised potable line stubs terminating cleanly at each plot boundary.',
    },
    {
      id: 'sp-8',
      layer: 'utilities',
      title: 'Fibre Conduit Readiness',
      summary: 'Empty telecom ducts pre-laid under road edges for future high-speed broadband.',
    },
    {
      id: 'sp-9',
      layer: 'structural',
      title: 'Perimeter Compound & Entry Gate',
      summary: 'Masonry boundary wall with controlled arrival pavilion and visitor parking bay.',
    },
  ],
  masterplanPreview: {
    title: 'Illustrative Estate Masterplan',
    subtitle: 'Static Phase 2 concept preview showing central amphitheatre park, clubhouse zone, and plotted quadrants. Interactive plot selection arrives in Phase 3.',
    image: {
      id: 'sg-mp',
      url: masterplanRenderImg,
      alt: 'Top-down architectural watercolor masterplan illustration of a plotted gated estate',
      width: 1344,
      height: 756,
      kind: 'image',
    },
    downloadUrl: '/downloads/the-meadows-masterplan-demo.webp',
    downloadFileName: 'sylvan-grove-masterplan-demo.webp',
    downloadLabel: 'Download Concept Plan (WebP)',
    notes: [
      'Illustrative artwork only — not to scale and not an approved municipal layout.',
      'Interactive plot-level SVG markers and availability filters are active in Phase 3.',
    ],
  },
  masterplanInteractive: SYLVAN_GROVE_INTERACTIVE_MASTERPLAN,
  location: {
    addressLine: 'Sector Placeholder, Fictional East Growth Corridor (Demo Address)',
    corridorSummary:
      'Explore the illustrative schematic map to inspect how transit links, industrial belts, schools, healthcare, retail, and future growth drivers connect around the project.',
    mapPlaceholderNote:
      'Illustrative schematic SVG map only — no paid map APIs, real coordinates, or actual drive times are used.',
    landmarks: SYLVAN_GROVE_DEMO_LANDMARKS,
    connectivityMap: SYLVAN_GROVE_CONNECTIVITY_MAP,
  },
  seo: {
    title: 'The Sylvan Grove (Demo Microsite) — Real Estate OS',
    description:
      'Fictional demo project microsite built on the reusable Real Estate OS template. All content, specifications, and landmarks are illustrative demo data.',
  },
  published: true,
  updatedAt: '2026-12-29T00:00:00Z',
  isDemoData: true,
};

/**
 * Enriches the existing Phase 1 homepage demo projects so every portfolio card
 * opens a working, data-driven `/projects/:slug` microsite without dead links.
 */
function buildStandardMicrosites(): ProjectRecord[] {
  const enrichments: Record<string, Partial<ProjectRecord>> = {
    'the-meadows-estate': {
      overviewParagraphs: [
        'An illustrative 30-acre plotted community demonstrating serene avenue hierarchy, concealed utilities, and community park clusters.',
        'All project specifications, layout imagery, and connectivity entries shown on this microsite are clearly labeled demo placeholders.',
      ],
      stats: [
        { id: 'tm-1', target: 30, suffix: '', label: 'Acres Planned', detail: 'Demo Data' },
        { id: 'tm-2', target: 420, suffix: '', label: 'Total Plots', detail: 'Demo Data' },
        { id: 'tm-3', target: 42, suffix: '%', label: 'Open Canopy', detail: 'Demo Data' },
        { id: 'tm-4', target: 4, prefix: '0', suffix: '', label: 'Themed Parks', detail: 'Demo Data' },
      ],
      gallery: [
        { id: 'tm-g1', url: projectPlottedImg, alt: 'Aerial view of plotted community avenues', caption: 'Aerial Site View · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'tm-g2', url: parkTrailImg, alt: 'Shaded granite trail beneath mature trees', caption: 'Walking Trail · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'tm-g3', url: amphitheatreImg, alt: 'Sandstone amphitheatre in green park', caption: 'Amphitheatre Lawn · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'tm-g4', url: editorialShowcaseImg, alt: 'Clubhouse infinity pool at dusk', caption: 'Clubhouse Pool · Demo', width: 1344, height: 756, kind: 'image' },
      ],
      amenities: [
        { id: 'tm-a1', name: 'Park Trails', category: 'Landscape', description: 'Shaded pedestrian loops connecting pocket parks.', media: { id: 'tm-a1m', url: parkTrailImg, alt: 'Shaded park trail', kind: 'image' } },
        { id: 'tm-a2', name: 'Amphitheatre', category: 'Community', description: 'Open-air curved stone seating for gatherings.', media: { id: 'tm-a2m', url: amphitheatreImg, alt: 'Stone amphitheatre', kind: 'image' } },
        { id: 'tm-a3', name: 'Clubhouse Lounge', category: 'Clubhouse', description: 'Calm travertine lounge overlooking greenery.', media: { id: 'tm-a3m', url: clubhouseLoungeImg, alt: 'Clubhouse lounge', kind: 'image' } },
      ],
      specifications: [
        { id: 'tm-sp1', layer: 'surface', title: 'Concrete Avenues', summary: 'Wide low-glare RCC avenues with lined footpaths (Demo).' },
        { id: 'tm-sp2', layer: 'underground', title: 'Buried Electrical Lines', summary: 'Zero overhead cabling across plotted blocks (Demo).' },
        { id: 'tm-sp3', layer: 'utilities', title: 'Stormwater Recharge', summary: 'Kerb drains connected to recharge basins (Demo).' },
      ],
      masterplanPreview: {
        title: 'Concept Masterplan Preview',
        subtitle: 'Static illustrative preview — interactive SVG overlay enabled below.',
        image: { id: 'tm-mp', url: masterplanRenderImg, alt: 'Concept estate masterplan render', width: 1344, height: 756, kind: 'image' },
        downloadUrl: '/downloads/the-meadows-masterplan-demo.webp',
        downloadFileName: 'the-meadows-masterplan-demo.webp',
        downloadLabel: 'Download Concept Plan (WebP)',
      },
      masterplanInteractive: MEADOWS_INTERACTIVE_MASTERPLAN,
      location: {
        addressLine: 'Placeholder Avenue, East Growth Corridor (Demo)',
        corridorSummary: 'Illustrative proximity matrix for demonstration only.',
        mapPlaceholderNote: 'Interactive map scheduled for Phase 3; no real coordinates attached.',
        landmarks: [
          { id: 'tm-l1', projectId: 'demo-the-meadows', name: 'Expressway Access (Demo)', category: 'connectivity', distanceKm: 2.4, driveTimeMinutes: 7 },
          { id: 'tm-l2', projectId: 'demo-the-meadows', name: 'Industrial Corridor (Demo)', category: 'employment', distanceKm: 8, driveTimeMinutes: 18 },
          { id: 'tm-l3', projectId: 'demo-the-meadows', name: 'Day School Campus (Demo)', category: 'education', distanceKm: 6, driveTimeMinutes: 15 },
        ],
      },
    },
    'courtyard-villas-north': {
      overviewParagraphs: [
        'A fictional enclave of 48 low-density villas oriented around shaded internal courts, bronze screening, and passive airflow.',
        'Every figure and specification below is illustrative demo content for template verification.',
      ],
      stats: [
        { id: 'cv-1', target: 12, suffix: '', label: 'Acres', detail: 'Demo Data' },
        { id: 'cv-2', target: 48, suffix: '', label: 'Private Villas', detail: 'Demo Data' },
        { id: 'cv-3', target: 3200, suffix: '', label: 'Avg. Sq.ft', detail: 'Demo Data' },
        { id: 'cv-4', target: 100, suffix: '%', label: 'Ready (Demo)', detail: 'Demo Data' },
      ],
      gallery: [
        { id: 'cv-g1', url: projectVillasImg, alt: 'Limestone courtyard villa exterior', caption: 'Villa Elevation · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'cv-g2', url: philosophyCourtyardImg, alt: 'Travertine courtyard and pool', caption: 'Private Court · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'cv-g3', url: clubhouseLoungeImg, alt: 'Clubhouse lounge interior', caption: 'Resident Lounge · Demo', width: 1152, height: 864, kind: 'image' },
      ],
      amenities: [
        { id: 'cv-a1', name: 'Residents Pavilion', category: 'Clubhouse', description: 'Private lounge and library for villa residents.', media: { id: 'cv-a1m', url: clubhouseLoungeImg, alt: 'Clubhouse lounge', kind: 'image' } },
        { id: 'cv-a2', name: 'Pool Terrace', category: 'Wellness', description: 'Heated lap pool bordered by sandstone decks.', media: { id: 'cv-a2m', url: editorialShowcaseImg, alt: 'Pool deck', kind: 'image' } },
        { id: 'cv-a3', name: 'Garden Walks', category: 'Landscape', description: 'Quiet tree-lined internal pedestrian courts.', media: { id: 'cv-a3m', url: parkTrailImg, alt: 'Garden trail', kind: 'image' } },
      ],
      specifications: [
        { id: 'cv-sp1', layer: 'structural', title: 'Natural Stone Cladding', summary: 'Honed limestone exterior envelope with deep overhangs (Demo).' },
        { id: 'cv-sp2', layer: 'surface', title: 'Bronze Privacy Screens', summary: 'Operable vertical louvres moderating afternoon solar gain (Demo).' },
        { id: 'cv-sp3', layer: 'utilities', title: 'Solar & Rainwater Ready', summary: 'Conduit provisions for rooftop solar and greywater reuse (Demo).' },
      ],
      location: {
        addressLine: 'Placeholder Sector, North Airport Belt (Demo)',
        corridorSummary: 'Illustrative villa enclave connectivity summary.',
        mapPlaceholderNote: 'Illustrative schematic SVG map only — no paid map APIs, real coordinates, or actual drive times.',
        landmarks: [
          { id: 'cv-l1', projectId: 'demo-stone-courtyard', name: 'Airport Arterial Road (Demo)', category: 'connectivity', distanceKm: 11, driveTimeMinutes: 19 },
          { id: 'cv-l2', projectId: 'demo-stone-courtyard', name: 'Medical Centre (Demo)', category: 'healthcare', distanceKm: 5.5, driveTimeMinutes: 14 },
          { id: 'cv-l3', projectId: 'demo-stone-courtyard', name: 'Retail Plaza (Demo)', category: 'retail', distanceKm: 4.2, driveTimeMinutes: 11 },
        ],
      },
    },
    'canopy-terrace-residences': {
      overviewParagraphs: [
        'A fictional five-storey boutique residence wrapping each apartment in deep planted terraces and shaded bronze fins.',
        'All specifications, pricing indicators, and landmark times are demo placeholders.',
      ],
      stats: [
        { id: 'ct-1', target: 1.8, decimals: 1, suffix: '', label: 'Acres', detail: 'Demo Data' },
        { id: 'ct-2', target: 28, suffix: '', label: 'Residences', detail: 'Demo Data' },
        { id: 'ct-3', target: 5, prefix: '0', suffix: '', label: 'Storeys', detail: 'Demo Data' },
        { id: 'ct-4', target: 2, prefix: '0', suffix: '', label: 'Homes / Floor', detail: 'Demo Data' },
      ],
      gallery: [
        { id: 'ct-g1', url: projectApartmentsImg, alt: 'Mid-rise concrete and bronze residence with planted balconies', caption: 'Facade Study · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'ct-g2', url: clubhouseLoungeImg, alt: 'Double-height travertine lounge', caption: 'Lobby Lounge · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'ct-g3', url: philosophyCourtyardImg, alt: 'Minimalist courtyard with pool', caption: 'Entry Court · Demo', width: 1152, height: 864, kind: 'image' },
      ],
      amenities: [
        { id: 'ct-a1', name: 'Lobby Salon', category: 'Arrival', description: 'Quiet double-height travertine welcome lounge.', media: { id: 'ct-a1m', url: clubhouseLoungeImg, alt: 'Lobby lounge', kind: 'image' } },
        { id: 'ct-a2', name: 'Pocket Garden', category: 'Landscape', description: 'Ground-level shaded seating under mature canopy.', media: { id: 'ct-a2m', url: parkTrailImg, alt: 'Garden path', kind: 'image' } },
      ],
      specifications: [
        { id: 'ct-sp1', layer: 'structural', title: 'Architectural Concrete Frame', summary: 'Exposed warm-toned concrete slabs with planted edges (Demo).' },
        { id: 'ct-sp2', layer: 'utilities', title: 'Centralized Drip Irrigation', summary: 'Automated planter watering lines on every balcony (Demo).' },
      ],
      location: {
        addressLine: 'Placeholder Park Road, Central District (Demo)',
        corridorSummary: 'Illustrative urban connectivity placeholder.',
        mapPlaceholderNote: 'Illustrative schematic SVG map only — no paid map APIs, real coordinates, or actual drive times.',
        landmarks: [
          { id: 'ct-l1', projectId: 'demo-canopy-residences', name: 'Metro Station (Demo)', category: 'connectivity', distanceKm: 1.4, driveTimeMinutes: 6 },
          { id: 'ct-l2', projectId: 'demo-canopy-residences', name: 'City Park (Demo)', category: 'growth-driver', distanceKm: 0.9, driveTimeMinutes: 4 },
        ],
      },
    },
    'travertine-commercial-pavilion': {
      overviewParagraphs: [
        'A fictional Grade-A boutique office pavilion shaped by tall fluted travertine colonnades, acoustic glazing, and calm arrival plazas.',
        'All occupancy, sizing, and proximity entries are clearly labeled demo data.',
      ],
      stats: [
        { id: 'tp-1', target: 185, suffix: 'K', label: 'Sq.ft Area', detail: 'Demo Data' },
        { id: 'tp-2', target: 16, suffix: '', label: 'Floor Suites', detail: 'Demo Data' },
        { id: 'tp-3', target: 100, suffix: '%', label: 'Leased (Demo)', detail: 'Demo Data' },
        { id: 'tp-4', target: 4, prefix: '0', suffix: '', label: 'Levels', detail: 'Demo Data' },
      ],
      gallery: [
        { id: 'tp-g1', url: projectCommercialImg, alt: 'Travertine commercial pavilion at dusk', caption: 'Arrival Plaza · Demo', width: 1152, height: 864, kind: 'image' },
        { id: 'tp-g2', url: clubhouseLoungeImg, alt: 'Double-height travertine interior lobby', caption: 'Lobby Gallery · Demo', width: 1152, height: 864, kind: 'image' },
      ],
      amenities: [
        { id: 'tp-a1', name: 'Arrival Gallery', category: 'Arrival', description: 'Double-height stone lobby for tenant reception.', media: { id: 'tp-a1m', url: clubhouseLoungeImg, alt: 'Interior gallery', kind: 'image' } },
        { id: 'tp-a2', name: 'Reflecting Plaza', category: 'Outdoor', description: 'Shaded granite court framing the west entry.', media: { id: 'tp-a2m', url: projectCommercialImg, alt: 'Arrival plaza', kind: 'image' } },
      ],
      specifications: [
        { id: 'tp-sp1', layer: 'structural', title: 'Fluted Travertine Colonnade', summary: 'Deep exterior shading fins lowering cooling loads (Demo).' },
        { id: 'tp-sp2', layer: 'utilities', title: 'Acoustic Double Glazing', summary: 'High-efficiency low-E bronze-framed curtain wall (Demo).' },
      ],
      location: {
        addressLine: 'Placeholder Tech Avenue, South Corridor (Demo)',
        corridorSummary: 'Illustrative commercial corridor connectivity summary.',
        mapPlaceholderNote: 'Illustrative schematic SVG map only — no paid map APIs, real coordinates, or actual drive times.',
        landmarks: [
          { id: 'tp-l1', projectId: 'demo-travertine-pavilion', name: 'Transit Interchange (Demo)', category: 'connectivity', distanceKm: 2.1, driveTimeMinutes: 8 },
          { id: 'tp-l2', projectId: 'demo-travertine-pavilion', name: 'Tech Cluster (Demo)', category: 'employment', distanceKm: 1.5, driveTimeMinutes: 5 },
        ],
      },
    },
  };

  return DEMO_PROJECTS.map((project) => ({
    ...project,
    ...(enrichments[project.slug] ?? {}),
  }));
}

export const MICROSITE_PROJECTS: readonly ProjectRecord[] = [
  DEMO_FLAGSHIP_PROJECT,
  ...buildStandardMicrosites(),
];

export function getProjectBySlug(slug: string | undefined): ProjectRecord | undefined {
  if (!slug) return undefined;
  return MICROSITE_PROJECTS.find((project) => project.slug === slug);
}
