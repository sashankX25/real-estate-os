import {
  CORPORATE_NAV_ITEMS,
  EXPERTISE_ITEMS,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data/corporate';
import { ROUTES } from '@/config/routes';
import { sanitizeSectionBackgrounds } from '@/lib/theme/colorTheme';
import { sanitizeSectionStylesMap, TYPOGRAPHY_PRESETS } from '@/lib/theme/typographyTheme';
import type {
  CompanyProfile,
  CorporateThemeSectionKey,
  FounderPageConfig,
  FounderThemeSectionKey,
  HomepageConfig,
  HomepageSectionConfig,
  HomepageSectionId,
  TestimonialsSectionConfig,
  TypographyPresetId,
} from '@/types';

const DEFAULT_SECTION_IDS: readonly HomepageSectionId[] = [
  'overview',
  'stats',
  'projects',
  'expertise',
  'showcase',
  'enquire',
];

const DEFAULT_COMPANY_SUMMARY =
  'A real estate development and mandate house presenting plotted sanctuaries, courtyard residences, and boutique commercial addresses.';

export const DEFAULT_PUBLIC_COMPANY: CompanyProfile = {
  id: 'company-meraki',
  legalName: 'Meraki Prop Solutions',
  brandName: 'Meraki Prop Solutions',
  tagline: 'Real Estate Development & Mandate',
  summary: DEFAULT_COMPANY_SUMMARY,
  metrics: [],
  contact: {
    phone: '',
    email: '',
    officeAddress: '',
    socialLinks: [],
  },
  seo: {
    title: 'Meraki Prop Solutions — Real Estate Development & Mandate',
    description:
      'Curated real estate development, mandate advisory, and project presentations by Meraki Prop Solutions.',
  },
  brandPreset: 'meraki',
  isDemoData: false,
};

/** Strictly disabled and empty by default — never seed invented founder biography or credentials. */
export const DEFAULT_FOUNDER_CONFIG: FounderPageConfig = {
  enabled: false,
  showInNav: true,
  navLabel: 'Our Founder',
  fullName: '',
  designation: '',
  headline: '',
  intro: '',
  portraitUrl: '',
  portraitAlt: '',
  portraitFocalPoint: '50% 25%',
  shortBio: '',
  biographyParagraphs: [],
  journey: '',
  philosophy: '',
  vision: '',
  mission: '',
  personalMessage: '',
  milestones: [],
  ctaLabel: 'Begin a Conversation',
  ctaHref: '/#enquire',
  socialLinks: [],
  seo: {
    title: '',
    description: '',
    ogImageUrl: '',
    canonicalUrl: '',
  },
};

/** Strictly disabled and empty by default — never seed fake customer testimonials. */
export const DEFAULT_TESTIMONIALS_CONFIG: TestimonialsSectionConfig = {
  enabled: false,
  eyebrow: 'VOICES OF MERAKI',
  headline: 'Every space leaves a story.',
  description:
    'The experiences, trust and perspectives of the people who have been part of our journey.',
  items: [],
};

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  hero: {
    eyebrow: HERO_CONTENT.eyebrow,
    headline: HERO_CONTENT.headline,
    subheadline: HERO_CONTENT.subheadline,
    primaryCta: { ...HERO_CONTENT.primaryCta },
    secondaryCta: { ...HERO_CONTENT.secondaryCta },
    image: { ...HERO_CONTENT.image },
    focalPoint: '50% 50%',
    overlayOpacity: 0.6,
    caption: "Artist's impression",
  },
  sections: [
    {
      id: 'overview',
      label: 'Philosophy & Overview',
      enabled: true,
      eyebrow: OVERVIEW_CONTENT.eyebrow,
      headline: OVERVIEW_CONTENT.headline,
      description: '',
      paragraphs: [...OVERVIEW_CONTENT.paragraphs],
      pillars: OVERVIEW_CONTENT.pillars.map((p) => ({ label: p.label, value: p.value })),
      image: { ...OVERVIEW_CONTENT.image },
    },
    {
      id: 'stats',
      label: 'Company Metrics',
      enabled: true,
      eyebrow: 'Track Record',
      headline: 'Verified Figures',
    },
    {
      id: 'projects',
      label: 'Featured Portfolio',
      enabled: true,
      eyebrow: 'Selected Portfolio',
      headline: 'Developments curated for lasting value.',
    },
    {
      id: 'expertise',
      label: 'Capabilities & Expertise',
      enabled: true,
      eyebrow: 'Capabilities',
      headline: 'From raw parcel to enduring neighbourhood.',
      description:
        'Integrated development planning and mandate discipline across every stage of a real estate lifecycle.',
    },
    {
      id: 'showcase',
      label: 'Editorial Craft Showcase',
      enabled: true,
      eyebrow: SHOWCASE_CONTENT.eyebrow,
      headline: SHOWCASE_CONTENT.headline,
      description: SHOWCASE_CONTENT.body,
      image: { ...SHOWCASE_CONTENT.image },
    },
    {
      id: 'enquire',
      label: 'Private Enquiry',
      enabled: true,
      eyebrow: 'Private Enquiry',
      headline: 'Begin a conversation.',
      description:
        'Request project briefs, schedule a guided advisory call, or discuss an exclusive development mandate.',
    },
  ],
  // Strictly EMPTY by default — fictional demo statistics must never display in production.
  stats: [],
  expertiseItems: EXPERTISE_ITEMS.map((item) => ({ ...item, enabled: true })),
  showcaseHighlights: SHOWCASE_CONTENT.highlights.map((h) => ({ ...h })),
  showcaseSlides: [...SHOWCASE_CONTENT.slides],
  featuredProjects: {
    enabled: true,
    items: [],
  },
  contact: {
    eyebrow: 'Private Enquiry',
    headline: 'Begin a conversation.',
    description:
      'Request project briefs, schedule a guided advisory call, or discuss an exclusive development mandate.',
    submitLabel: 'Submit Enquiry',
    phone: '',
    email: '',
    officeAddress: '',
  },
  footer: {
    introduction: DEFAULT_COMPANY_SUMMARY,
    copyrightText: '',
    links: [
      ...CORPORATE_NAV_ITEMS.map((item) => ({ label: item.label, href: item.href })),
      { label: 'Enquire', href: ROUTES.corporate.enquire },
    ],
  },
  featuredPopup: {
    enabled: false,
    projectId: '',
    headline: '',
    description: '',
    imageUrl: '',
    imageAlt: '',
    ctaLabel: 'Explore Project',
    delaySeconds: 4,
    frequency: 'once_per_session',
  },
  seo: {
    title: 'Meraki Prop Solutions — Real Estate Development & Mandate',
    description:
      'Curated real estate development, mandate advisory, and project presentations by Meraki Prop Solutions.',
  },
  founder: DEFAULT_FOUNDER_CONFIG,
  testimonials: DEFAULT_TESTIMONIALS_CONFIG,
  corporateTheme: { sections: {} },
  founderTheme: { sections: {} },
};

/**
 * Safely merges partial or previously stored HomepageConfig JSON onto DEFAULT_HOMEPAGE_CONFIG.
 * Guarantees no demo metrics or popup ever activate accidentally.
 */
export function mergeHomepageConfig(raw: unknown): HomepageConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_HOMEPAGE_CONFIG;
  const r = raw as Partial<HomepageConfig>;

  const rawSections = Array.isArray(r.sections) ? r.sections : [];
  const byId = new Map<HomepageSectionId, HomepageSectionConfig>();
  for (const s of rawSections) {
    if (s && DEFAULT_SECTION_IDS.includes(s.id)) {
      const def = DEFAULT_HOMEPAGE_CONFIG.sections.find((d) => d.id === s.id)!;
      byId.set(s.id, {
        ...def,
        ...s,
        label: s.label || def.label,
        enabled: typeof s.enabled === 'boolean' ? s.enabled : def.enabled,
        image: s.image?.url ? s.image : def.image,
        paragraphs:
          Array.isArray(s.paragraphs) && s.paragraphs.length > 0 ? s.paragraphs : def.paragraphs,
        pillars:
          Array.isArray(s.pillars) && s.pillars.length > 0 ? s.pillars : def.pillars,
      });
    }
  }
  const orderedSections: HomepageSectionConfig[] = [];
  for (const s of rawSections) {
    if (s && byId.has(s.id) && !orderedSections.some((o) => o.id === s.id)) {
      orderedSections.push(byId.get(s.id)!);
    }
  }
  for (const def of DEFAULT_HOMEPAGE_CONFIG.sections) {
    if (!orderedSections.some((o) => o.id === def.id)) {
      orderedSections.push(byId.get(def.id) ?? def);
    }
  }

  const popup = r.featuredPopup;
  const delayNum = Number(popup?.delaySeconds);
  const clampedDelay = Number.isFinite(delayNum) ? Math.min(60, Math.max(0, Math.round(delayNum))) : 4;
  const overlayNum = Number(r.hero?.overlayOpacity);
  const clampedOverlay = Number.isFinite(overlayNum)
    ? Math.min(0.9, Math.max(0.2, overlayNum))
    : DEFAULT_HOMEPAGE_CONFIG.hero.overlayOpacity;

  return {
    hero: {
      ...DEFAULT_HOMEPAGE_CONFIG.hero,
      ...(r.hero ?? {}),
      primaryCta: {
        ...DEFAULT_HOMEPAGE_CONFIG.hero.primaryCta,
        ...(r.hero?.primaryCta ?? {}),
      },
      secondaryCta: {
        ...DEFAULT_HOMEPAGE_CONFIG.hero.secondaryCta,
        ...(r.hero?.secondaryCta ?? {}),
      },
      image: r.hero?.image?.url ? r.hero.image : DEFAULT_HOMEPAGE_CONFIG.hero.image,
      focalPoint: r.hero?.focalPoint || DEFAULT_HOMEPAGE_CONFIG.hero.focalPoint,
      overlayOpacity: clampedOverlay,
    },
    sections: orderedSections,
    stats: Array.isArray(r.stats) ? r.stats : [],
    expertiseItems:
      Array.isArray(r.expertiseItems) && r.expertiseItems.length > 0
        ? r.expertiseItems
        : DEFAULT_HOMEPAGE_CONFIG.expertiseItems,
    showcaseHighlights:
      Array.isArray(r.showcaseHighlights) && r.showcaseHighlights.length > 0
        ? r.showcaseHighlights
        : DEFAULT_HOMEPAGE_CONFIG.showcaseHighlights,
    showcaseSlides:
      Array.isArray(r.showcaseSlides) && r.showcaseSlides.length > 0
        ? r.showcaseSlides
        : DEFAULT_HOMEPAGE_CONFIG.showcaseSlides,
    featuredProjects: {
      enabled:
        typeof r.featuredProjects?.enabled === 'boolean'
          ? r.featuredProjects.enabled
          : DEFAULT_HOMEPAGE_CONFIG.featuredProjects.enabled,
      items: Array.isArray(r.featuredProjects?.items) ? r.featuredProjects.items : [],
    },
    contact: {
      ...DEFAULT_HOMEPAGE_CONFIG.contact,
      ...(r.contact ?? {}),
    },
    footer: {
      ...DEFAULT_HOMEPAGE_CONFIG.footer,
      ...(r.footer ?? {}),
      links:
        Array.isArray(r.footer?.links) && r.footer.links.length > 0
          ? r.footer.links
          : DEFAULT_HOMEPAGE_CONFIG.footer.links,
    },
    featuredPopup: {
      ...DEFAULT_HOMEPAGE_CONFIG.featuredPopup,
      ...(popup ?? {}),
      enabled: popup?.enabled === true,
      delaySeconds: clampedDelay,
      frequency:
        popup?.frequency === 'every_visit' ||
        popup?.frequency === 'once_per_session' ||
        popup?.frequency === 'once_per_day'
          ? popup.frequency
          : 'once_per_session',
      ctaLabel: popup?.ctaLabel || 'Explore Project',
    },
    seo: {
      title: r.seo?.title?.trim() || DEFAULT_HOMEPAGE_CONFIG.seo.title,
      description: r.seo?.description?.trim() || DEFAULT_HOMEPAGE_CONFIG.seo.description,
    },
    founder: {
      ...DEFAULT_FOUNDER_CONFIG,
      ...(r.founder ?? {}),
      enabled: r.founder?.enabled === true,
      showInNav: r.founder?.showInNav !== false,
      navLabel: r.founder?.navLabel?.trim() || 'Our Founder',
      biographyParagraphs: Array.isArray(r.founder?.biographyParagraphs)
        ? r.founder.biographyParagraphs
        : [],
      milestones: Array.isArray(r.founder?.milestones) ? r.founder.milestones : [],
      socialLinks: Array.isArray(r.founder?.socialLinks) ? r.founder.socialLinks : [],
      seo: {
        ...DEFAULT_FOUNDER_CONFIG.seo,
        ...(r.founder?.seo ?? {}),
      },
    },
    testimonials: {
      ...DEFAULT_TESTIMONIALS_CONFIG,
      ...(r.testimonials ?? {}),
      enabled: r.testimonials?.enabled === true,
      eyebrow: r.testimonials?.eyebrow?.trim() || DEFAULT_TESTIMONIALS_CONFIG.eyebrow,
      headline: r.testimonials?.headline?.trim() || DEFAULT_TESTIMONIALS_CONFIG.headline,
      description: typeof r.testimonials?.description === 'string' ? r.testimonials.description : '',
      items: Array.isArray(r.testimonials?.items) ? r.testimonials.items : [],
    },
    corporateTheme: {
      presetId: r.corporateTheme?.presetId,
      typographyPresetId: TYPOGRAPHY_PRESETS.some((p) => p.id === r.corporateTheme?.typographyPresetId)
        ? (r.corporateTheme?.typographyPresetId as TypographyPresetId)
        : undefined,
      sections: sanitizeSectionBackgrounds<CorporateThemeSectionKey>(r.corporateTheme?.sections),
      sectionStyles: sanitizeSectionStylesMap<CorporateThemeSectionKey>(
        r.corporateTheme?.sectionStyles,
      ),
    },
    founderTheme: {
      presetId: r.founderTheme?.presetId,
      typographyPresetId: TYPOGRAPHY_PRESETS.some((p) => p.id === r.founderTheme?.typographyPresetId)
        ? (r.founderTheme?.typographyPresetId as TypographyPresetId)
        : undefined,
      sections: sanitizeSectionBackgrounds<FounderThemeSectionKey>(r.founderTheme?.sections),
      sectionStyles: sanitizeSectionStylesMap<FounderThemeSectionKey>(
        r.founderTheme?.sectionStyles,
      ),
    },
  };
}
