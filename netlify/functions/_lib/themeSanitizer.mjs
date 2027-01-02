const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const APPROVED_FONTS = new Set(['cormorant-garamond', 'plus-jakarta-sans', 'jetbrains-mono']);
const SURFACE_TREATMENTS = new Set(['flat', 'subtle-border', 'elevated']);
const TEXT_TRANSFORMS = new Set(['none', 'uppercase', 'capitalize']);
const TEXT_ALIGNS = new Set(['left', 'center', 'right']);
const FONT_WEIGHTS = new Set([400, 500, 600, 700]);

export function sanitizeHexColor(value) {
  if (typeof value !== 'string') return null;
  const raw = value.trim().toLowerCase();
  if (!HEX_RE.test(raw)) return null;
  if (raw.length === 4) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return raw;
}

export function sanitizeThemeSections(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const hex = sanitizeHexColor(v);
    if (hex) out[k] = hex;
  }
  return out;
}

function clampNum(v, min, max) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  return Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000;
}

/**
 * Strictly sanitizes a per-zone visual style object (colours, allowlisted font keys,
 * bounded numeric typography scales, and enum-only treatments) so arbitrary CSS cannot
 * enter Supabase JSONB snapshots.
 */
export function sanitizeSectionVisualStyle(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};

  const colorFields = [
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
  for (const field of colorFields) {
    const hex = sanitizeHexColor(raw[field]);
    if (hex) out[field] = hex;
  }

  for (const fontField of ['displayFont', 'headingFont', 'bodyFont', 'eyebrowFont']) {
    if (typeof raw[fontField] === 'string' && APPROVED_FONTS.has(raw[fontField])) {
      out[fontField] = raw[fontField];
    }
  }

  if (typeof raw.surfaceTreatment === 'string' && SURFACE_TREATMENTS.has(raw.surfaceTreatment)) {
    out.surfaceTreatment = raw.surfaceTreatment;
  }
  if (typeof raw.textTransform === 'string' && TEXT_TRANSFORMS.has(raw.textTransform)) {
    out.textTransform = raw.textTransform;
  }
  if (typeof raw.textAlign === 'string' && TEXT_ALIGNS.has(raw.textAlign)) {
    out.textAlign = raw.textAlign;
  }
  if (typeof raw.fontWeight === 'number' && FONT_WEIGHTS.has(raw.fontWeight)) {
    out.fontWeight = raw.fontWeight;
  }

  const overlayOpacity = clampNum(raw.overlayOpacity, 0.15, 0.95);
  if (overlayOpacity !== undefined) out.overlayOpacity = overlayOpacity;

  const lineHeight = clampNum(raw.lineHeight, 1.0, 2.1);
  if (lineHeight !== undefined) out.lineHeight = lineHeight;

  const letterSpacingEm = clampNum(raw.letterSpacingEm, -0.05, 0.28);
  if (letterSpacingEm !== undefined) out.letterSpacingEm = letterSpacingEm;

  if (raw.responsive && typeof raw.responsive === 'object' && !Array.isArray(raw.responsive)) {
    const resp = {};
    const r = raw.responsive;
    const hD = clampNum(r.headingSizeDesktop, 22, 84);
    const hT = clampNum(r.headingSizeTablet, 20, 68);
    const hM = clampNum(r.headingSizeMobile, 18, 52);
    const bD = clampNum(r.bodySizeDesktop, 13, 22);
    const bT = clampNum(r.bodySizeTablet, 13, 20);
    const bM = clampNum(r.bodySizeMobile, 13, 19);
    if (hD !== undefined) resp.headingSizeDesktop = hD;
    if (hT !== undefined) resp.headingSizeTablet = hT;
    if (hM !== undefined) resp.headingSizeMobile = hM;
    if (bD !== undefined) resp.bodySizeDesktop = bD;
    if (bT !== undefined) resp.bodySizeTablet = bT;
    if (bM !== undefined) resp.bodySizeMobile = bM;
    if (Object.keys(resp).length > 0) out.responsive = resp;
  }

  return Object.keys(out).length > 0 ? out : null;
}

export function sanitizeSectionStylesMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const cleaned = sanitizeSectionVisualStyle(v);
    if (cleaned) out[k] = cleaned;
  }
  return out;
}

export function sanitizeEnquiryPromptConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const delay = clampNum(Number(raw.delaySeconds), 5, 30);
  return {
    enabled: raw.enabled !== false,
    delaySeconds: delay !== undefined ? Math.round(delay) : 8,
    eyebrow: String(raw.eyebrow ?? '').trim().slice(0, 120),
    headline: String(raw.headline ?? '').trim().slice(0, 160),
    description: String(raw.description ?? '').trim().slice(0, 320),
    ctaLabel: String(raw.ctaLabel ?? '').trim().slice(0, 80),
    dismissLabel: String(raw.dismissLabel ?? '').trim().slice(0, 60),
  };
}
