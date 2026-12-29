import type { CompanyProfile, MediaAsset, ProjectRecord } from '@/types';
import { ROUTES } from '@/config/routes';
import heroEstateImg from '@/assets/images/hero_estate.webp';
import philosophyCourtyardImg from '@/assets/images/philosophy_courtyard.webp';
import editorialShowcaseImg from '@/assets/images/editorial_showcase.webp';
import projectPlottedImg from '@/assets/images/project_plotted.webp';
import projectVillasImg from '@/assets/images/project_villas.webp';
import projectApartmentsImg from '@/assets/images/project_apartments.webp';
import projectCommercialImg from '@/assets/images/project_commercial.webp';
import clubhouseLoungeImg from '@/assets/images/amenity_clubhouse_lounge.webp';
import parkTrailImg from '@/assets/images/amenity_park_trail.webp';
import amphitheatreImg from '@/assets/images/amenity_amphitheatre.webp';

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface AnimatedStat {
  readonly id: string;
  readonly target: number;
  readonly decimals?: number;
  readonly prefix?: string;
  readonly suffix: string;
  readonly label: string;
  readonly detail: string;
}

export interface ExpertiseItem {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly summary: string;
  readonly icon: 'compass' | 'building' | 'handshake' | 'shield';
  readonly deliverable: string;
}

export interface ShowcaseHighlight {
  readonly id: string;
  readonly label: string;
  readonly text: string;
}

export const CORPORATE_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Philosophy', href: ROUTES.corporate.overview },
  { label: 'Portfolio', href: ROUTES.corporate.projects },
  { label: 'Expertise', href: ROUTES.corporate.expertise },
  { label: 'Craft', href: ROUTES.corporate.showcase },
];

/**
 * DEMO DATA — Illustrative company profile for Phase 1.
 * Replace with verified client copy or Supabase data in later phases.
 */
export const DEMO_COMPANY_PROFILE: CompanyProfile = {
  id: 'demo-company-01',
  legalName: 'Aranya Landmarks (Demo Entity)',
  brandName: 'Aranya Landmarks',
  tagline: 'Architecture grounded in land, longevity, and quiet restraint.',
  summary:
    'An illustrative real estate development and mandate house shaping plotted sanctuaries, courtyard residences, and boutique commercial addresses across high-growth corridors.',
  metrics: [
    { id: 'area', label: 'Developed & Mandated Area', value: '4.2', unit: 'Mn Sq.ft' },
    { id: 'families', label: 'Families & Investors', value: '1,250+', unit: 'Demo Figure' },
    { id: 'legacy', label: 'Advisory Heritage', value: '14+', unit: 'Years' },
    { id: 'corridors', label: 'Active Growth Corridors', value: '06', unit: 'Markets' },
  ],
  contact: {
    phone: '+91 00000 00000',
    email: 'enquiries@demo-example.invalid',
    officeAddress: '100 Demo Boulevard, Indiranagar Placeholder, Bengaluru 560000 (Demo Data)',
    // Intentionally empty: social links render strictly when real profiles are configured.
    socialLinks: [],
  },
  seo: {
    title: 'Aranya Landmarks — Demo Corporate Platform | Real Estate OS',
    description:
      'Editorial corporate homepage demonstration built on Real Estate OS. All company metrics, projects, and contact details are clearly labeled demo data.',
  },
  isDemoData: true,
};

export const HERO_CONTENT = {
  eyebrow: 'Real Estate Development & Mandate · Demo Showcase',
  headline: 'Places shaped for generations, not cycles.',
  subheadline:
    'Thoughtfully masterplanned plotted communities, low-density villas, and architectural residences built with honest materials and enduring land value.',
  primaryCta: { label: 'Explore Portfolio', href: ROUTES.corporate.projects },
  secondaryCta: { label: 'Register Interest', href: ROUTES.corporate.enquire },
  image: {
    url: heroEstateImg,
    alt: 'Cantilevered travertine and dark teak residential estate entrance framed by mature banyan trees at dusk',
    width: 1344,
    height: 756,
  },
  caption: 'Illustrative demo imagery',
} as const;

export const OVERVIEW_CONTENT = {
  eyebrow: 'Philosophy',
  headline: 'Before a wall is raised, the land is listened to.',
  paragraphs: [
    'Great real estate begins beneath the surface — with drainage contours, native tree canopy, solar orientation, and disciplined legal stewardship. Our model brings development planning and exclusive mandate strategy under a single roof.',
    'Every mandate is curated selectively so each community receives the architectural clarity, transparent documentation, and long-term care usually reserved for bespoke private commissions.',
  ],
  pillars: [
    { label: 'Low-Density Planning', value: 'Generous open canopy ratios' },
    { label: 'Transparent Mandates', value: 'Structured title & compliance clarity' },
    { label: 'Enduring Materiality', value: 'Natural stone, timber & native flora' },
  ],
  image: {
    url: philosophyCourtyardImg,
    alt: 'Minimalist warm travertine stone courtyard with vertical teak screens and shallow reflecting pool',
    width: 1152,
    height: 864,
  },
} as const;

export const DEMO_ANIMATED_STATS: readonly AnimatedStat[] = [
  {
    id: 'sqft',
    target: 4.2,
    decimals: 1,
    suffix: 'M+',
    label: 'Sq.ft Planned & Mandated',
    detail: 'Illustrative demo figure',
  },
  {
    id: 'families',
    target: 1250,
    suffix: '+',
    label: 'Families Represented',
    detail: 'Illustrative demo figure',
  },
  {
    id: 'years',
    target: 14,
    suffix: '+',
    label: 'Years of Advisory Craft',
    detail: 'Illustrative demo figure',
  },
  {
    id: 'corridors',
    target: 6,
    prefix: '0',
    suffix: '',
    label: 'Active Corridors',
    detail: 'Illustrative demo figure',
  },
];

/**
 * DEMO PROJECTS — Clearly labeled illustrative records adhering to `ProjectRecord`.
 * Clicking opens a lightweight preview drawer inside Phase 1 (full microsites arrive in Phase 2).
 */
export const DEMO_PROJECTS: readonly ProjectRecord[] = [
  {
    id: 'demo-the-meadows',
    slug: 'the-meadows-estate',
    name: 'The Meadows Estate',
    subtitle: 'Serviced villa plots woven through mature groves and quiet pocket parks.',
    summary:
      'An illustrative 30-acre plotted community designed around wide tree-lined avenues, concealed underground utilities, rainwater recharge basins, and a low-slung clubhouse pavilion.',
    category: 'plotted-development',
    status: 'ongoing',
    locationLabel: 'East Growth Corridor · Demo Location',
    startingPriceDisplay: 'From ₹48L (Demo)',
    totalAreaDisplay: '30 Acres · Demo',
    unitCount: 420,
    registrations: [{ label: 'RERA Reference', reraNumber: 'DEMO-RERA-PLACEHOLDER-001' }],
    heroMedia: {
      id: 'media-meadows',
      url: projectPlottedImg,
      alt: 'Aerial view of a landscaped gated plotted community surrounded by green countryside',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    gallery: [],
    highlights: [
      { id: 'h1', label: 'Estate Scale', value: '30 Acres (Demo)' },
      { id: 'h2', label: 'Open & Green Ratio', value: '42% (Demo)' },
      { id: 'h3', label: 'Infrastructure', value: 'Underground Utilities' },
    ],
    amenities: [],
    specifications: [],
    seo: {
      title: 'The Meadows Estate (Demo)',
      description: 'Illustrative plotted development record.',
    },
    published: true,
    updatedAt: '2026-12-29T00:00:00Z',
    isDemoData: true,
  },
  {
    id: 'demo-stone-courtyard',
    slug: 'courtyard-villas-north',
    name: 'Stone Courtyard Villas',
    subtitle: 'Low-density limestone residences conceived around private garden courts.',
    summary:
      'An illustrative collection of 48 contemporary courtyard villas using natural stone cladding, bronze privacy screens, passive cross-ventilation, and shaded garden terraces.',
    category: 'villas',
    status: 'ready',
    locationLabel: 'North Airport Belt · Demo Location',
    startingPriceDisplay: 'From ₹2.4Cr (Demo)',
    totalAreaDisplay: '12 Acres · Demo',
    unitCount: 48,
    registrations: [{ label: 'RERA Reference', reraNumber: 'DEMO-RERA-PLACEHOLDER-002' }],
    heroMedia: {
      id: 'media-villas',
      url: projectVillasImg,
      alt: 'Contemporary limestone and concrete courtyard villa with frangipani tree and reflecting basin',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    gallery: [],
    highlights: [
      { id: 'h1', label: 'Inventory', value: '48 Villas (Demo)' },
      { id: 'h2', label: 'Plot Sizes', value: '2,400–3,600 sq.ft (Demo)' },
      { id: 'h3', label: 'Handover', value: 'Ready to Move (Demo)' },
    ],
    amenities: [],
    specifications: [],
    seo: {
      title: 'Stone Courtyard Villas (Demo)',
      description: 'Illustrative villa development record.',
    },
    published: true,
    updatedAt: '2026-12-29T00:00:00Z',
    isDemoData: true,
  },
  {
    id: 'demo-canopy-residences',
    slug: 'canopy-terrace-residences',
    name: 'Canopy Terrace Residences',
    subtitle: 'Boutique mid-rise homes wrapped in deep planted verandahs.',
    summary:
      'An illustrative five-storey residential sanctuary where every apartment extends onto deep landscaped balconies framed by vertical bronze louvres and existing rain-tree canopy.',
    category: 'apartments',
    status: 'upcoming',
    locationLabel: 'Central Park District · Demo Location',
    startingPriceDisplay: 'Price on Request (Demo)',
    totalAreaDisplay: '1.8 Acres · Demo',
    unitCount: 28,
    registrations: [{ label: 'Registration', reraNumber: 'DEMO-PRELAUNCH-PLACEHOLDER' }],
    heroMedia: {
      id: 'media-apartments',
      url: projectApartmentsImg,
      alt: 'Refined mid-rise concrete and bronze residential building with cascading balcony greenery',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    gallery: [],
    highlights: [
      { id: 'h1', label: 'Residences', value: '28 Homes (Demo)' },
      { id: 'h2', label: 'Typology', value: '3 & 4 BHK (Demo)' },
      { id: 'h3', label: 'Release', value: 'Upcoming Mandate (Demo)' },
    ],
    amenities: [],
    specifications: [],
    seo: {
      title: 'Canopy Terrace Residences (Demo)',
      description: 'Illustrative boutique apartment record.',
    },
    published: true,
    updatedAt: '2026-12-29T00:00:00Z',
    isDemoData: true,
  },
  {
    id: 'demo-travertine-pavilion',
    slug: 'travertine-commercial-pavilion',
    name: 'The Colonnade Pavilion',
    subtitle: 'Sculptural boutique workspace shaped by stone rhythm and daylight.',
    summary:
      'An illustrative Grade-A commercial address featuring tall fluted travertine colonnades, double-height arrival gallery, acoustic glazing, and a serene granite reflecting court.',
    category: 'commercial',
    status: 'completed',
    locationLabel: 'South Tech Corridor · Demo Location',
    startingPriceDisplay: 'Leased / Sold Out (Demo)',
    totalAreaDisplay: '185,000 sq.ft · Demo',
    unitCount: 16,
    registrations: [{ label: 'Occupancy Reference', reraNumber: 'DEMO-OC-PLACEHOLDER-004' }],
    heroMedia: {
      id: 'media-commercial',
      url: projectCommercialImg,
      alt: 'Boutique commercial pavilion with fluted travertine colonnades and glowing lobby at dusk',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    gallery: [],
    highlights: [
      { id: 'h1', label: 'Gross Area', value: '185,000 sq.ft (Demo)' },
      { id: 'h2', label: 'Floor Plates', value: 'Full-Floor Suites (Demo)' },
      { id: 'h3', label: 'Status', value: 'Completed (Demo)' },
    ],
    amenities: [],
    specifications: [],
    seo: {
      title: 'The Colonnade Pavilion (Demo)',
      description: 'Illustrative boutique commercial record.',
    },
    published: true,
    updatedAt: '2026-12-29T00:00:00Z',
    isDemoData: true,
  },
];

export const EXPERTISE_ITEMS: readonly ExpertiseItem[] = [
  {
    id: 'exp-advisory',
    number: '01',
    title: 'Land & Development Advisory',
    summary:
      'Feasibility analysis, corridor positioning, product-mix strategy, and architectural brief alignment before capital breaks ground.',
    icon: 'compass',
    deliverable: 'Corridor & Feasibility Brief',
  },
  {
    id: 'exp-masterplan',
    number: '02',
    title: 'Masterplanning & Infrastructure',
    summary:
      'Coordination of site contours, concealed utilities, landscaped commons, and phased inventory layouts built for lasting liveability.',
    icon: 'building',
    deliverable: 'Design & Infrastructure Oversight',
  },
  {
    id: 'exp-mandate',
    number: '03',
    title: 'Exclusive Sales Mandates',
    summary:
      'Brand storytelling, pricing architecture, digital microsites, channel governance, and disciplined enquiry-to-closure execution.',
    icon: 'handshake',
    deliverable: 'Go-To-Market & Revenue Mandate',
  },
  {
    id: 'exp-stewardship',
    number: '04',
    title: 'Compliance & Stewardship',
    summary:
      'Transparent documentation trails, structured handover readiness, and association transition processes that protect buyer confidence.',
    icon: 'shield',
    deliverable: 'Lifecycle Governance',
  },
];

export const SHOWCASE_CONTENT = {
  eyebrow: 'Materiality & Craft',
  headline: 'Quiet architecture ages with grace.',
  body:
    'Rather than chasing spectacle, we favour generous shade, honest local stone, calm arrival courts, and infrastructure engineered to remain invisible for decades.',
  image: {
    url: editorialShowcaseImg,
    alt: 'Clubhouse infinity pool with teak timber pergola overlooking green meadows at golden hour',
    width: 1344,
    height: 756,
  },
  slides: [
    {
      id: 'craft-slide-1',
      url: editorialShowcaseImg,
      alt: 'Clubhouse infinity pool with teak timber pergola overlooking green meadows at golden hour',
      caption: 'Horizon Pool Court · Demo Study',
      width: 1344,
      height: 756,
      kind: 'image',
    },
    {
      id: 'craft-slide-2',
      url: clubhouseLoungeImg,
      alt: 'Double-height travertine clubhouse lounge overlooking tropical gardens',
      caption: 'Double-Height Travertine Lounge · Demo Study',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'craft-slide-3',
      url: philosophyCourtyardImg,
      alt: 'Minimalist limestone courtyard with teak louvres and shallow reflecting pool',
      caption: 'Limestone Arrival Court · Demo Study',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'craft-slide-4',
      url: parkTrailImg,
      alt: 'Shaded granite walking trail curving beneath flowering rain trees',
      caption: 'Canopy Pedestrian Trail · Demo Study',
      width: 1152,
      height: 864,
      kind: 'image',
    },
    {
      id: 'craft-slide-5',
      url: amphitheatreImg,
      alt: 'Curved sandstone open-air amphitheatre set into a manicured green lawn',
      caption: 'Sandstone Amphitheatre · Demo Study',
      width: 1152,
      height: 864,
      kind: 'image',
    },
  ] as readonly MediaAsset[],
  highlights: [
    {
      id: 'sh-1',
      label: 'Passive Comfort',
      text: 'Deep overhangs, timber louvres, and cross-ventilated plans tuned for warm climates.',
    },
    {
      id: 'sh-2',
      label: 'Water & Canopy',
      text: 'Stormwater recharge basins and mature native tree avenues planted ahead of handover.',
    },
    {
      id: 'sh-3',
      label: 'Measured Scale',
      text: 'Human-scaled pavilions and pocket parks designed for quiet daily rituals.',
    },
  ] as readonly ShowcaseHighlight[],
} as const;
