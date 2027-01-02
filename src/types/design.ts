export type ApprovedFontId =
  | 'cormorant-garamond'
  | 'plus-jakarta-sans'
  | 'jetbrains-mono';

export type TypographyPresetId =
  | 'meraki-editorial'
  | 'contemporary-architectural'
  | 'classic-luxury'
  | 'minimal-modern';

export type SurfaceTreatment = 'flat' | 'subtle-border' | 'elevated';

export type TextTransformOption = 'none' | 'uppercase' | 'capitalize';

export type TextAlignOption = 'left' | 'center' | 'right';

export type FontWeightOption = 400 | 500 | 600 | 700;

export interface ResponsiveFontScale {
  /** Heading font size in px (clamped 22..76). */
  readonly headingSizeDesktop?: number;
  readonly headingSizeTablet?: number;
  readonly headingSizeMobile?: number;
  /** Body font size in px (clamped 13..22). */
  readonly bodySizeDesktop?: number;
  readonly bodySizeTablet?: number;
  readonly bodySizeMobile?: number;
}

/**
 * Full per-zone visual style overrides stored safely in existing JSONB theme snapshots.
 * Every field is optional so omitted properties cleanly inherit from parent / default tokens.
 */
export interface SectionVisualStyle {
  /* A. Surface */
  readonly backgroundColor?: string;
  readonly borderColor?: string;
  readonly surfaceTreatment?: SurfaceTreatment;
  readonly overlayOpacity?: number; // 0.15..0.95 (for image/hero sections where applicable)

  /* B. Typography & Text */
  readonly headingColor?: string;
  readonly bodyColor?: string;
  readonly mutedColor?: string;
  readonly eyebrowColor?: string;
  readonly linkColor?: string;
  readonly accentTextColor?: string;
  readonly displayFont?: ApprovedFontId;
  readonly headingFont?: ApprovedFontId;
  readonly bodyFont?: ApprovedFontId;
  readonly eyebrowFont?: ApprovedFontId;
  readonly fontWeight?: FontWeightOption;
  readonly lineHeight?: number; // 1.0..2.1
  readonly letterSpacingEm?: number; // -0.05..0.28
  readonly textTransform?: TextTransformOption;
  readonly textAlign?: TextAlignOption;
  readonly responsive?: ResponsiveFontScale;

  /* C. Interactive Elements */
  readonly primaryButtonBg?: string;
  readonly primaryButtonText?: string;
  readonly secondaryButtonBg?: string;
  readonly secondaryButtonText?: string;
  readonly hoverColor?: string;
  readonly focusColor?: string;
  readonly buttonBorderColor?: string;
  readonly disabledColor?: string;
}

/**
 * Delayed non-blocking enquiry prompt configured per project microsite.
 * Zero PII is ever stored in browser storage for frequency capping.
 */
export interface ProjectEnquiryPromptConfig {
  readonly enabled: boolean;
  /** Active visible dwell time in seconds before displaying prompt (default 8, bounded 5..30). */
  readonly delaySeconds: number;
  readonly eyebrow: string;
  readonly headline: string;
  readonly description: string;
  readonly ctaLabel: string;
  readonly dismissLabel: string;
}

export type ReraApplicabilityStatus =
  | 'registered'
  | 'exempt'
  | 'not_applicable'
  | 'pending_verification';

export interface LegalDocumentCopy {
  readonly published: boolean;
  readonly title: string;
  readonly lastUpdated?: string;
  readonly body: string;
}

export interface CompanyLegalConfig {
  /** Notice version recorded with enquiry submissions and consent logs. */
  readonly privacyNoticeVersion: string;
  readonly cookiePolicyVersion: string;
  readonly entityRegistrationId?: string; // e.g. CIN/LLPIN/GSTIN — never fabricated
  readonly privacyEmail?: string;
  readonly grievanceOfficerName?: string;
  readonly grievanceOfficerDesignation?: string;
  readonly grievanceOfficerEmail?: string;
  readonly grievanceOfficerPhone?: string;
  readonly dataRetentionSummary?: string;
  /** Legal review status for Consumer Protection (E-Commerce) Rules, 2020 applicability. */
  readonly ecommerceApplicability: 'review' | 'not_applicable' | 'applicable';
  readonly ecommerceNote?: string;
  /** Optional CMS-edited published copy for legal routes. Missing verified fields stay draft/omitted. */
  readonly privacyNotice?: LegalDocumentCopy;
  readonly cookiePolicy?: LegalDocumentCopy;
  readonly termsOfUse?: LegalDocumentCopy;
  readonly legalDisclaimer?: LegalDocumentCopy;
  readonly grievancePage?: LegalDocumentCopy;
}

export interface ConsentPreferences {
  readonly necessary: true;
  readonly preferences: boolean;
  readonly analytics: boolean;
  readonly marketing: boolean;
  readonly version: string;
  readonly updatedAt: string;
}
