import type { CSSProperties } from 'react';
import type {
  CorporateThemeSectionKey,
  FounderThemeSectionKey,
  MicrositeThemeSectionKey,
} from '@/types';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Strictly validates a #RGB or #RRGGBB HEX colour; rejects arbitrary CSS, url(), or declarations. */
export function isValidHexColor(value: string | undefined | null): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

/** Expands #RGB to lowercase #rrggbb or returns null for invalid input. */
export function normalizeHexColor(value: string | undefined | null): string | null {
  if (!isValidHexColor(value)) return null;
  const raw = value.trim().toLowerCase();
  if (raw.length === 4) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return raw;
}

/** Sanitizes a section background map, keeping only strictly validated HEX values. */
export function sanitizeSectionBackgrounds<K extends string>(
  raw: Record<string, unknown> | undefined | null,
): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    const norm = normalizeHexColor(typeof v === 'string' ? v : null);
    if (norm) out[k as K] = norm;
  }
  return out;
}

function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeHexColor(hex) ?? '#faf8f4';
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16),
  ];
}

function channelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance (0 = black, 1 = white). */
export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

/** WCAG 2.1 contrast ratio between two HEX colours (1 to 21). */
export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isDarkSurface(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.24;
}

export function getRecommendedForeground(hex: string): string {
  return isDarkSurface(hex) ? '#faf8f4' : '#1a1c1a';
}

export interface ContrastStatus {
  readonly ratio: number;
  readonly foreground: string;
  readonly isDark: boolean;
  readonly level: 'AAA' | 'AA' | 'WARN';
  readonly message: string;
}

export function evaluateSurfaceContrast(hex: string): ContrastStatus {
  const norm = normalizeHexColor(hex);
  if (!norm) {
    return {
      ratio: 0,
      foreground: '#1a1c1a',
      isDark: false,
      level: 'WARN',
      message: 'Enter a valid HEX colour (e.g. #FAF8F4).',
    };
  }
  const fg = getRecommendedForeground(norm);
  const ratio = Math.round(getContrastRatio(norm, fg) * 100) / 100;
  const dark = isDarkSurface(norm);
  if (ratio >= 7) {
    return { ratio, foreground: fg, isDark: dark, level: 'AAA', message: `Strong contrast (${ratio}:1 AAA).` };
  }
  if (ratio >= 4.5) {
    return { ratio, foreground: fg, isDark: dark, level: 'AA', message: `Accessible contrast (${ratio}:1 AA).` };
  }
  return {
    ratio,
    foreground: fg,
    isDark: dark,
    level: 'WARN',
    message: `Low contrast (${ratio}:1). Consider a lighter or deeper shade for readability.`,
  };
}

/** Returns 'dark' or 'light' for a valid HEX colour, or undefined when unset/invalid. */
export function getSectionSurfaceTone(hex?: string | null): 'dark' | 'light' | undefined {
  const norm = normalizeHexColor(hex);
  if (!norm) return undefined;
  return isDarkSurface(norm) ? 'dark' : 'light';
}

/**
 * Guaranteed on-dark foreground variables for photographic hero/overlay surfaces
 * and dark scrims so an ancestor light `global` theme never flips hero text dark.
 */
export function getOnDarkMediaStyle(): CSSProperties {
  return {
    color: '#faf8f4',
    '--re-ink': '#faf8f4',
    '--re-ink-secondary': '#e3e8e3',
    '--re-ink-muted': '#cfd6cf',
    '--re-ink-inverse': '#faf8f4',
    '--re-ink-inverse-muted': '#dce2dc',
    '--re-accent-soft': '#f0e8da',
    '--re-border-inverse': 'rgba(250, 248, 244, 0.28)',
    '--re-cta-bg': '#faf8f4',
    '--re-cta-ink': '#15251f',
  } as CSSProperties;
}

/**
 * Computes inline background + scoped CSS custom properties for a section wrapper
 * ONLY when a valid custom HEX override is configured. Returns undefined when unset
 * so existing design-system tokens remain completely intact.
 *
 * IMPORTANT: Light-surface themes MUST NEVER override `--re-ink-inverse` or
 * `--re-border-inverse` to dark colours, because descendants such as transparent
 * headers, photo heroes, image overlay cards, and dark footers inherit them.
 */
export function getSectionThemeStyle(hex?: string | null): CSSProperties | undefined {
  const norm = normalizeHexColor(hex);
  if (!norm) return undefined;
  const dark = isDarkSurface(norm);
  if (dark) {
    return {
      backgroundColor: norm,
      color: '#faf8f4',
      '--re-section-bg': norm,
      '--re-canvas': norm,
      '--re-surface': 'rgba(250, 248, 244, 0.08)',
      '--re-surface-muted': 'rgba(250, 248, 244, 0.05)',
      '--re-surface-elevated': 'rgba(250, 248, 244, 0.1)',
      '--re-ink': '#faf8f4',
      '--re-ink-secondary': '#dce2dc',
      '--re-ink-muted': '#c4cec5',
      '--re-ink-inverse': '#faf8f4',
      '--re-ink-inverse-muted': '#d4dad4',
      '--re-accent': '#e0a07d',
      '--re-accent-hover': '#ecc0a5',
      '--re-accent-soft': 'rgba(224, 160, 125, 0.18)',
      '--re-brand-soft': 'rgba(250, 248, 244, 0.12)',
      '--re-cta-bg': '#faf8f4',
      '--re-cta-ink': '#15251f',
      '--re-status-neutral': '#e2e6e1',
      '--re-status-neutral-bg': 'rgba(250, 248, 244, 0.12)',
      '--re-border': 'rgba(250, 248, 244, 0.22)',
      '--re-border-strong': 'rgba(250, 248, 244, 0.36)',
      '--re-border-inverse': 'rgba(250, 248, 244, 0.26)',
    } as CSSProperties;
  }
  return {
    backgroundColor: norm,
    color: '#1a1c1a',
    '--re-section-bg': norm,
    '--re-canvas': norm,
    '--re-surface': '#ffffff',
    '--re-surface-muted': 'rgba(26, 28, 26, 0.05)',
    '--re-surface-elevated': '#fcfbf8',
    '--re-ink': '#1a1c1a',
    '--re-ink-secondary': '#3e4640',
    '--re-ink-muted': '#535b54',
    '--re-accent': '#7b5822',
    '--re-accent-hover': '#634519',
    '--re-accent-soft': '#f0e8da',
    '--re-brand-soft': '#e6ece9',
    '--re-cta-bg': '#1a3128',
    '--re-cta-ink': '#faf8f4',
    '--re-status-neutral': '#4b534d',
    '--re-status-neutral-bg': '#eceae4',
    '--re-border': 'rgba(26, 28, 26, 0.14)',
    '--re-border-strong': 'rgba(26, 28, 26, 0.28)',
  } as CSSProperties;
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface ThemeSectionMeta<K extends string> {
  readonly key: K;
  readonly label: string;
  readonly defaultHex: string;
}

export const CORPORATE_THEME_SECTIONS: readonly ThemeSectionMeta<CorporateThemeSectionKey>[] = [
  { key: 'global', label: 'Global Page Background', defaultHex: '#faf8f4' },
  { key: 'header', label: 'Header / Navigation', defaultHex: '#faf8f4' },
  { key: 'hero', label: 'Hero Background Base', defaultHex: '#15251f' },
  { key: 'overview', label: 'Overview / Philosophy', defaultHex: '#faf8f4' },
  { key: 'stats', label: 'Statistics', defaultHex: '#f2efe8' },
  { key: 'projects', label: 'Featured Projects', defaultHex: '#faf8f4' },
  { key: 'expertise', label: 'Expertise / Services', defaultHex: '#f2efe8' },
  { key: 'showcase', label: 'Editorial Showcase', defaultHex: '#15251f' },
  { key: 'testimonials', label: 'Testimonials', defaultHex: '#f2efe8' },
  { key: 'enquire', label: 'Enquiry Section', defaultHex: '#faf8f4' },
  { key: 'footer', label: 'Footer', defaultHex: '#15251f' },
];

export const FOUNDER_THEME_SECTIONS: readonly ThemeSectionMeta<FounderThemeSectionKey>[] = [
  { key: 'global', label: 'Founder Page Background', defaultHex: '#faf8f4' },
  { key: 'header', label: 'Header / Navigation', defaultHex: '#faf8f4' },
  { key: 'hero', label: 'Founder Hero', defaultHex: '#15251f' },
  { key: 'profile', label: 'Profile / Portrait', defaultHex: '#faf8f4' },
  { key: 'biography', label: 'Biography', defaultHex: '#f2efe8' },
  { key: 'journey', label: 'Professional Journey', defaultHex: '#faf8f4' },
  { key: 'philosophy', label: 'Philosophy & Vision', defaultHex: '#15251f' },
  { key: 'milestones', label: 'Milestones', defaultHex: '#faf8f4' },
  { key: 'message', label: 'Personal Message', defaultHex: '#f2efe8' },
  { key: 'enquire', label: 'Enquiry CTA', defaultHex: '#faf8f4' },
  { key: 'footer', label: 'Footer', defaultHex: '#15251f' },
];

export const MICROSITE_THEME_SECTIONS: readonly ThemeSectionMeta<MicrositeThemeSectionKey>[] = [
  { key: 'global', label: 'Global Page Background', defaultHex: '#faf8f4' },
  { key: 'header', label: 'Header / Navigation', defaultHex: '#faf8f4' },
  { key: 'hero', label: 'Hero Background Base', defaultHex: '#15251f' },
  { key: 'overview', label: 'Project Overview / Highlights', defaultHex: '#faf8f4' },
  { key: 'stats', label: 'Statistics / Showcase', defaultHex: '#15251f' },
  { key: 'amenities', label: 'Amenities', defaultHex: '#f2efe8' },
  { key: 'environment', label: 'Environment & Landscape', defaultHex: '#faf8f4' },
  { key: 'specifications', label: 'Specifications', defaultHex: '#f2efe8' },
  { key: 'gallery', label: 'Editorial Sequence / Gallery', defaultHex: '#faf8f4' },
  { key: 'location', label: 'Location & Connectivity', defaultHex: '#faf8f4' },
  { key: 'masterplan', label: 'Interactive Masterplan', defaultHex: '#faf8f4' },
  { key: 'documents', label: 'Documents & Brochure', defaultHex: '#f2efe8' },
  { key: 'enquire', label: 'Enquiry Section', defaultHex: '#faf8f4' },
  { key: 'footer', label: 'Footer', defaultHex: '#15251f' },
];

export const QUICK_THEME_SWATCHES: readonly { readonly label: string; readonly hex: string }[] = [
  { label: 'Warm Ivory', hex: '#faf8f4' },
  { label: 'Travertine', hex: '#f2efe8' },
  { label: 'Soft Linen', hex: '#ebe5d9' },
  { label: 'Sage Mist', hex: '#e9efea' },
  { label: 'Pure White', hex: '#ffffff' },
  { label: 'Forest Green', hex: '#1a3128' },
  { label: 'Deep Canopy', hex: '#15251f' },
  { label: 'Charcoal Pine', hex: '#1b1f1d' },
  { label: 'Burnished Bronze', hex: '#7b5822' },
  { label: 'Moss Slate', hex: '#2f453b' },
];

export interface ThemePreset {
  readonly id: 'meraki-signature' | 'light-editorial' | 'botanical' | 'dark-editorial';
  readonly name: string;
  readonly description: string;
  readonly previewSwatches: readonly string[];
  readonly corporate: Partial<Record<CorporateThemeSectionKey, string>>;
  readonly founder: Partial<Record<FounderThemeSectionKey, string>>;
  readonly microsite: Partial<Record<MicrositeThemeSectionKey, string>>;
}

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'meraki-signature',
    name: 'Meraki Signature',
    description: 'Warm ivory, deep forest green, travertine, and burnished bronze.',
    previewSwatches: ['#faf8f4', '#1a3128', '#f2efe8', '#7b5822'],
    corporate: {
      global: '#faf8f4',
      header: '#faf8f4',
      hero: '#15251f',
      overview: '#faf8f4',
      stats: '#f2efe8',
      projects: '#faf8f4',
      expertise: '#f2efe8',
      showcase: '#15251f',
      testimonials: '#f2efe8',
      enquire: '#faf8f4',
      footer: '#15251f',
    },
    founder: {
      global: '#faf8f4',
      header: '#faf8f4',
      hero: '#15251f',
      profile: '#faf8f4',
      biography: '#f2efe8',
      journey: '#faf8f4',
      philosophy: '#15251f',
      milestones: '#faf8f4',
      message: '#f2efe8',
      enquire: '#faf8f4',
      footer: '#15251f',
    },
    microsite: {
      global: '#faf8f4',
      header: '#faf8f4',
      hero: '#15251f',
      overview: '#faf8f4',
      stats: '#15251f',
      amenities: '#f2efe8',
      environment: '#faf8f4',
      specifications: '#f2efe8',
      gallery: '#faf8f4',
      location: '#faf8f4',
      masterplan: '#faf8f4',
      documents: '#f2efe8',
      enquire: '#faf8f4',
      footer: '#15251f',
    },
  },
  {
    id: 'light-editorial',
    name: 'Light Editorial',
    description: 'Soft ivory, pale limestone, and calm neutral gallery surfaces.',
    previewSwatches: ['#fcfbf8', '#f4f0e8', '#eae4d8', '#faf8f4'],
    corporate: {
      global: '#fcfbf8',
      header: '#fcfbf8',
      hero: '#242926',
      overview: '#fcfbf8',
      stats: '#f4f0e8',
      projects: '#fcfbf8',
      expertise: '#f4f0e8',
      showcase: '#ebe5d9',
      testimonials: '#f4f0e8',
      enquire: '#fcfbf8',
      footer: '#1f2320',
    },
    founder: {
      global: '#fcfbf8',
      header: '#fcfbf8',
      hero: '#f4f0e8',
      profile: '#fcfbf8',
      biography: '#f4f0e8',
      journey: '#fcfbf8',
      philosophy: '#ebe5d9',
      milestones: '#fcfbf8',
      message: '#f4f0e8',
      enquire: '#fcfbf8',
      footer: '#1f2320',
    },
    microsite: {
      global: '#fcfbf8',
      header: '#fcfbf8',
      hero: '#242926',
      overview: '#fcfbf8',
      stats: '#ebe5d9',
      amenities: '#f4f0e8',
      environment: '#fcfbf8',
      specifications: '#f4f0e8',
      gallery: '#fcfbf8',
      location: '#f4f0e8',
      masterplan: '#fcfbf8',
      documents: '#f4f0e8',
      enquire: '#fcfbf8',
      footer: '#1f2320',
    },
  },
  {
    id: 'botanical',
    name: 'Botanical',
    description: 'Warm off-white paired with sage mist, moss, and deep forest.',
    previewSwatches: ['#f8f7f2', '#e9efea', '#2f453b', '#162820'],
    corporate: {
      global: '#f8f7f2',
      header: '#f8f7f2',
      hero: '#162820',
      overview: '#f8f7f2',
      stats: '#e9efea',
      projects: '#f8f7f2',
      expertise: '#e9efea',
      showcase: '#1a3128',
      testimonials: '#e9efea',
      enquire: '#f8f7f2',
      footer: '#162820',
    },
    founder: {
      global: '#f8f7f2',
      header: '#f8f7f2',
      hero: '#162820',
      profile: '#f8f7f2',
      biography: '#e9efea',
      journey: '#f8f7f2',
      philosophy: '#243a31',
      milestones: '#e9efea',
      message: '#f8f7f2',
      enquire: '#e9efea',
      footer: '#162820',
    },
    microsite: {
      global: '#f8f7f2',
      header: '#f8f7f2',
      hero: '#162820',
      overview: '#f8f7f2',
      stats: '#1a3128',
      amenities: '#e9efea',
      environment: '#dfe8e1',
      specifications: '#f8f7f2',
      gallery: '#e9efea',
      location: '#f8f7f2',
      masterplan: '#e9efea',
      documents: '#f8f7f2',
      enquire: '#e9efea',
      footer: '#162820',
    },
  },
  {
    id: 'dark-editorial',
    name: 'Dark Editorial',
    description: 'Deep forest, charcoal green, and restrained warm bronze accents.',
    previewSwatches: ['#14211c', '#1b2b24', '#22332b', '#7b5822'],
    corporate: {
      global: '#14211c',
      header: '#14211c',
      hero: '#0f1915',
      overview: '#14211c',
      stats: '#1b2b24',
      projects: '#14211c',
      expertise: '#1b2b24',
      showcase: '#0f1915',
      testimonials: '#1b2b24',
      enquire: '#14211c',
      footer: '#0d1512',
    },
    founder: {
      global: '#14211c',
      header: '#14211c',
      hero: '#0f1915',
      profile: '#14211c',
      biography: '#1b2b24',
      journey: '#14211c',
      philosophy: '#22332b',
      milestones: '#14211c',
      message: '#1b2b24',
      enquire: '#14211c',
      footer: '#0d1512',
    },
    microsite: {
      global: '#14211c',
      header: '#14211c',
      hero: '#0f1915',
      overview: '#14211c',
      stats: '#1b2b24',
      amenities: '#1b2b24',
      environment: '#14211c',
      specifications: '#1b2b24',
      gallery: '#14211c',
      location: '#1b2b24',
      masterplan: '#14211c',
      documents: '#1b2b24',
      enquire: '#14211c',
      footer: '#0d1512',
    },
  },
];
