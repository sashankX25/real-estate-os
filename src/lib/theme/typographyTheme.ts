import type { CSSProperties } from 'react';
import type {
  ApprovedFontId,
  FontWeightOption,
  SectionVisualStyle,
  TextAlignOption,
  TextTransformOption,
  TypographyPresetId,
} from '@/types';
import { getContrastRatio, getSectionThemeStyle, isDarkSurface, normalizeHexColor } from './colorTheme';

export const APPROVED_FONT_OPTIONS: readonly {
  readonly id: ApprovedFontId;
  readonly label: string;
  readonly stack: string;
  readonly roleHint: string;
}[] = [
  {
    id: 'cormorant-garamond',
    label: 'Cormorant Garamond',
    stack: "'Cormorant Garamond', Georgia, Cambria, 'Times New Roman', serif",
    roleHint: 'Display & editorial serif',
  },
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    stack: "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, sans-serif",
    roleHint: 'Clean modern body & UI sans',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    stack: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    roleHint: 'Uppercase eyebrows & metadata',
  },
];

export const FONT_STACK_MAP: Record<ApprovedFontId, string> = {
  'cormorant-garamond': "'Cormorant Garamond', Georgia, Cambria, 'Times New Roman', serif",
  'plus-jakarta-sans': "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, sans-serif",
  'jetbrains-mono': "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
};

export interface TypographyPreset {
  readonly id: TypographyPresetId;
  readonly name: string;
  readonly description: string;
  readonly style: SectionVisualStyle;
}

export const TYPOGRAPHY_PRESETS: readonly TypographyPreset[] = [
  {
    id: 'meraki-editorial',
    name: 'Meraki Editorial',
    description: 'Signature pairing: Cormorant Garamond headings, Plus Jakarta Sans body, JetBrains Mono labels.',
    style: {
      displayFont: 'cormorant-garamond',
      headingFont: 'cormorant-garamond',
      bodyFont: 'plus-jakarta-sans',
      eyebrowFont: 'jetbrains-mono',
      fontWeight: 500,
      lineHeight: 1.08,
      letterSpacingEm: -0.015,
      textTransform: 'none',
    },
  },
  {
    id: 'contemporary-architectural',
    name: 'Contemporary Architectural',
    description: 'Crisp geometric sans headings paired with measured editorial spacing and calm mono metadata.',
    style: {
      displayFont: 'plus-jakarta-sans',
      headingFont: 'plus-jakarta-sans',
      bodyFont: 'plus-jakarta-sans',
      eyebrowFont: 'jetbrains-mono',
      fontWeight: 600,
      lineHeight: 1.12,
      letterSpacingEm: -0.025,
      textTransform: 'none',
    },
  },
  {
    id: 'classic-luxury',
    name: 'Classic Luxury',
    description: 'Expressive high-contrast serif hierarchy with generous line rhythm and restrained tracking.',
    style: {
      displayFont: 'cormorant-garamond',
      headingFont: 'cormorant-garamond',
      bodyFont: 'plus-jakarta-sans',
      eyebrowFont: 'jetbrains-mono',
      fontWeight: 400,
      lineHeight: 1.04,
      letterSpacingEm: 0.005,
      textTransform: 'none',
    },
  },
  {
    id: 'minimal-modern',
    name: 'Minimal Modern',
    description: 'Understated architectural sans-serif with tight headings and calm, readable proportions.',
    style: {
      displayFont: 'plus-jakarta-sans',
      headingFont: 'plus-jakarta-sans',
      bodyFont: 'plus-jakarta-sans',
      eyebrowFont: 'plus-jakarta-sans',
      fontWeight: 500,
      lineHeight: 1.15,
      letterSpacingEm: -0.02,
      textTransform: 'none',
    },
  },
];

const APPROVED_FONT_SET = new Set<string>(Object.keys(FONT_STACK_MAP));
const WEIGHT_SET = new Set<number>([400, 500, 600, 700]);
const TRANSFORM_SET = new Set<string>(['none', 'uppercase', 'capitalize']);
const ALIGN_SET = new Set<string>(['left', 'center', 'right']);

function clampNum(v: unknown, min: number, max: number): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  return Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000;
}

/** Sanitizes a single zone's full visual style object safely. */
export function sanitizeSectionVisualStyle(raw: unknown): SectionVisualStyle | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  const colorKeys = [
    'backgroundColor',
    'borderColor',
    'headingColor',
    'bodyColor',
    'mutedColor',
    'eyebrowColor',
    'linkColor',
    'accentTextColor',
    'primaryButtonBg',
    'primaryButtonText',
    'secondaryButtonBg',
    'secondaryButtonText',
    'hoverColor',
    'focusColor',
    'buttonBorderColor',
    'disabledColor',
  ];
  for (const key of colorKeys) {
    const norm = normalizeHexColor(typeof r[key] === 'string' ? (r[key] as string) : null);
    if (norm) out[key] = norm;
  }

  for (const fk of ['displayFont', 'headingFont', 'bodyFont', 'eyebrowFont']) {
    if (typeof r[fk] === 'string' && APPROVED_FONT_SET.has(r[fk] as string)) {
      out[fk] = r[fk];
    }
  }
  if (typeof r.surfaceTreatment === 'string' && ['flat', 'subtle-border', 'elevated'].includes(r.surfaceTreatment)) {
    out.surfaceTreatment = r.surfaceTreatment;
  }
  if (typeof r.fontWeight === 'number' && WEIGHT_SET.has(r.fontWeight)) {
    out.fontWeight = r.fontWeight as FontWeightOption;
  }
  if (typeof r.textTransform === 'string' && TRANSFORM_SET.has(r.textTransform)) {
    out.textTransform = r.textTransform as TextTransformOption;
  }
  if (typeof r.textAlign === 'string' && ALIGN_SET.has(r.textAlign)) {
    out.textAlign = r.textAlign as TextAlignOption;
  }

  const overlayOpacity = clampNum(r.overlayOpacity, 0.15, 0.95);
  if (overlayOpacity !== undefined) out.overlayOpacity = overlayOpacity;
  const lineHeight = clampNum(r.lineHeight, 1.0, 2.1);
  if (lineHeight !== undefined) out.lineHeight = lineHeight;
  const letterSpacingEm = clampNum(r.letterSpacingEm, -0.05, 0.28);
  if (letterSpacingEm !== undefined) out.letterSpacingEm = letterSpacingEm;

  if (r.responsive && typeof r.responsive === 'object' && !Array.isArray(r.responsive)) {
    const resp = r.responsive as Record<string, unknown>;
    const cleanedResp: Record<string, number> = {};
    const fields: Array<[string, number, number]> = [
      ['headingSizeDesktop', 22, 84],
      ['headingSizeTablet', 20, 68],
      ['headingSizeMobile', 18, 52],
      ['bodySizeDesktop', 13, 22],
      ['bodySizeTablet', 13, 20],
      ['bodySizeMobile', 13, 19],
    ];
    for (const [f, min, max] of fields) {
      const val = clampNum(resp[f], min, max);
      if (val !== undefined) cleanedResp[f] = val;
    }
    if (Object.keys(cleanedResp).length > 0) out.responsive = cleanedResp;
  }

  return Object.keys(out).length > 0 ? (out as SectionVisualStyle) : undefined;
}

export function sanitizeSectionStylesMap<K extends string>(
  raw: Record<string, unknown> | undefined | null,
): Partial<Record<K, SectionVisualStyle>> {
  const out: Partial<Record<K, SectionVisualStyle>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    const clean = sanitizeSectionVisualStyle(v);
    if (clean) out[k as K] = clean;
  }
  return out;
}

export interface ZoneContrastCheck {
  readonly role: string;
  readonly fg: string;
  readonly bg: string;
  readonly ratio: number;
  readonly level: 'AAA' | 'AA' | 'WARN' | 'BLOCK';
  readonly message: string;
}

/**
 * Evaluates every active foreground/background pairing in a theme zone
 * so inaccessible overrides are flagged or blocked prior to publishing.
 */
export function evaluateZoneContrast(
  defaultBg: string,
  style: SectionVisualStyle | undefined,
  legacyBg?: string,
): ZoneContrastCheck[] {
  const bg = normalizeHexColor(style?.backgroundColor ?? legacyBg) ?? normalizeHexColor(defaultBg) ?? '#faf8f4';
  const dark = isDarkSurface(bg);
  const defaultHeading = dark ? '#faf8f4' : '#1a1c1a';
  const defaultBody = dark ? '#dce2dc' : '#3e4640';
  const defaultEyebrow = dark ? '#e0a07d' : '#7b5822';
  const defaultBtnBg = dark ? '#faf8f4' : '#1a3128';
  const defaultBtnText = dark ? '#15251f' : '#faf8f4';

  const pairs: Array<[string, string, string, number]> = [
    ['Heading', normalizeHexColor(style?.headingColor) ?? defaultHeading, bg, 3.0],
    ['Body Text', normalizeHexColor(style?.bodyColor) ?? defaultBody, bg, 4.5],
    ['Eyebrow', normalizeHexColor(style?.eyebrowColor) ?? defaultEyebrow, bg, 4.5],
    [
      'Primary CTA',
      normalizeHexColor(style?.primaryButtonText) ?? defaultBtnText,
      normalizeHexColor(style?.primaryButtonBg) ?? defaultBtnBg,
      4.5,
    ],
  ];

  return pairs.map(([role, fg, pairBg, minThreshold]) => {
    const ratio = Math.round(getContrastRatio(fg, pairBg) * 100) / 100;
    if (ratio >= 7) {
      return { role, fg, bg: pairBg, ratio, level: 'AAA', message: `${ratio}:1 AAA` };
    }
    if (ratio >= 4.5) {
      return { role, fg, bg: pairBg, ratio, level: 'AA', message: `${ratio}:1 AA` };
    }
    if (ratio >= minThreshold) {
      return { role, fg, bg: pairBg, ratio, level: 'WARN', message: `${ratio}:1 Low (AA Large)` };
    }
    return {
      role,
      fg,
      bg: pairBg,
      ratio,
      level: 'BLOCK',
      message: `${ratio}:1 Inaccessible — adjust colour before publishing`,
    };
  });
}

/**
 * Merges a legacy HEX background override with the rich per-zone `SectionVisualStyle`
 * into safe scoped CSS custom properties (zero raw CSS strings injected).
 */
export function buildCompositeSectionStyle(
  legacyBg?: string | null,
  visual?: SectionVisualStyle | null,
): { style?: CSSProperties; surface?: 'dark' | 'light'; hasTypography: boolean; hasSurfaceTreatment: string | null } {
  const effectiveBg = normalizeHexColor(visual?.backgroundColor ?? legacyBg);
  const base = (getSectionThemeStyle(effectiveBg) ?? {}) as Record<string, string | number>;
  let hasAny = Boolean(effectiveBg);
  let hasTypography = false;
  let hasSurfaceTreatment: string | null = null;

  if (visual) {
    if (visual.borderColor) {
      base['--re-border'] = visual.borderColor;
      base['--re-border-strong'] = visual.borderColor;
      hasAny = true;
    }
    if (visual.surfaceTreatment) {
      hasSurfaceTreatment = visual.surfaceTreatment;
      hasAny = true;
    }
    if (visual.headingColor) {
      base['--re-ink'] = visual.headingColor;
      hasAny = true;
    }
    if (visual.bodyColor) {
      base['--re-ink-secondary'] = visual.bodyColor;
      hasAny = true;
    }
    if (visual.mutedColor) {
      base['--re-ink-muted'] = visual.mutedColor;
      hasAny = true;
    }
    if (visual.eyebrowColor) {
      base['--re-accent'] = visual.eyebrowColor;
      hasAny = true;
    } else if (visual.accentTextColor) {
      base['--re-accent'] = visual.accentTextColor;
      hasAny = true;
    }
    if (visual.linkColor) {
      base['--re-link-color'] = visual.linkColor;
      hasAny = true;
    }
    if (visual.hoverColor) {
      base['--re-accent-hover'] = visual.hoverColor;
      hasAny = true;
    }
    if (visual.focusColor) {
      base['--re-focus-color'] = visual.focusColor;
      hasAny = true;
    }
    if (visual.primaryButtonBg) {
      base['--re-cta-bg'] = visual.primaryButtonBg;
      hasAny = true;
    }
    if (visual.primaryButtonText) {
      base['--re-cta-ink'] = visual.primaryButtonText;
      hasAny = true;
    }
    if (visual.secondaryButtonBg) {
      base['--re-sec-btn-bg'] = visual.secondaryButtonBg;
      hasAny = true;
    }
    if (visual.secondaryButtonText) {
      base['--re-sec-btn-ink'] = visual.secondaryButtonText;
      hasAny = true;
    }
    if (visual.buttonBorderColor) {
      base['--re-sec-btn-border'] = visual.buttonBorderColor;
      hasAny = true;
    }
    if (visual.disabledColor) {
      base['--re-disabled-color'] = visual.disabledColor;
      hasAny = true;
    }

    if (visual.displayFont) {
      base['--re-font-display'] = FONT_STACK_MAP[visual.displayFont];
      hasTypography = true;
      hasAny = true;
    }
    if (visual.headingFont) {
      base['--re-section-heading-font'] = FONT_STACK_MAP[visual.headingFont];
      hasTypography = true;
      hasAny = true;
    }
    if (visual.bodyFont) {
      base['--re-font-sans'] = FONT_STACK_MAP[visual.bodyFont];
      base['fontFamily'] = FONT_STACK_MAP[visual.bodyFont];
      hasTypography = true;
      hasAny = true;
    }
    if (visual.eyebrowFont) {
      base['--re-font-mono'] = FONT_STACK_MAP[visual.eyebrowFont];
      hasTypography = true;
      hasAny = true;
    }
    if (visual.fontWeight) {
      base['--re-section-h-weight'] = String(visual.fontWeight);
      hasTypography = true;
      hasAny = true;
    }
    if (visual.lineHeight !== undefined) {
      base['--re-section-h-lh'] = String(visual.lineHeight);
      hasTypography = true;
      hasAny = true;
    }
    if (visual.letterSpacingEm !== undefined) {
      base['--re-section-h-ls'] = `${visual.letterSpacingEm}em`;
      hasTypography = true;
      hasAny = true;
    }
    if (visual.textTransform) {
      base['--re-section-h-transform'] = visual.textTransform;
      hasTypography = true;
      hasAny = true;
    }
    if (visual.textAlign) {
      base['--re-section-align'] = visual.textAlign;
      hasTypography = true;
      hasAny = true;
    }
    if (visual.responsive) {
      const r = visual.responsive;
      if (r.headingSizeDesktop !== undefined) {
        base['--re-h-size-desktop'] = `${r.headingSizeDesktop}px`;
        hasTypography = true;
        hasAny = true;
      }
      if (r.headingSizeTablet !== undefined) {
        base['--re-h-size-tablet'] = `${r.headingSizeTablet}px`;
        hasTypography = true;
        hasAny = true;
      }
      if (r.headingSizeMobile !== undefined) {
        base['--re-h-size-mobile'] = `${r.headingSizeMobile}px`;
        hasTypography = true;
        hasAny = true;
      }
      if (r.bodySizeDesktop !== undefined) {
        base['--re-b-size-desktop'] = `${r.bodySizeDesktop}px`;
        hasTypography = true;
        hasAny = true;
      }
      if (r.bodySizeTablet !== undefined) {
        base['--re-b-size-tablet'] = `${r.bodySizeTablet}px`;
        hasTypography = true;
        hasAny = true;
      }
      if (r.bodySizeMobile !== undefined) {
        base['--re-b-size-mobile'] = `${r.bodySizeMobile}px`;
        hasTypography = true;
        hasAny = true;
      }
    }
  }

  return {
    style: hasAny ? (base as CSSProperties) : undefined,
    surface: effectiveBg ? (isDarkSurface(effectiveBg) ? 'dark' : 'light') : undefined,
    hasTypography,
    hasSurfaceTreatment,
  };
}
