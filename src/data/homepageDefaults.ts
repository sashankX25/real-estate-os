import {
  CORPORATE_NAV_ITEMS,
  DEMO_COMPANY_PROFILE,
  HERO_CONTENT,
  OVERVIEW_CONTENT,
  SHOWCASE_CONTENT,
} from '@/data/corporate';
import { ROUTES } from '@/config/routes';
import type { HomepageConfig, HomepageSectionConfig, HomepageSectionId } from '@/types';

const DEFAULT_SECTION_IDS: readonly HomepageSectionId[] = [
  'overview',
  'stats',
  'projects',
  'expertise',
  'showcase',
  'enquire',
];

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
    caption: HERO_CONTENT.caption,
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
      image: { ...OVERVIEW_CONTENT.image },
    },
    {
      id: 'stats',
      label: 'Track Record Snapshot',
      enabled: true,
      eyebrow: 'Track Record Snapshot',
      headline: 'Illustrative Figures',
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
    introduction: DEMO_COMPANY_PROFILE.summary,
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
};

/**
 * Safely merges partial or previously stored HomepageConfig JSON onto DEFAULT_HOMEPAGE_CONFIG
 * so new fields never cause undefined crashes and popup defaults strictly to OFF.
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
  };
}
