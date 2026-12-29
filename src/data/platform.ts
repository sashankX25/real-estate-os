export interface FoundationSwatch {
  readonly name: string;
  readonly token: string;
  readonly hex: string;
  readonly role: string;
}

export interface FoundationCheckItem {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly status: 'ready' | 'deferred';
}

/**
 * DEMO / FOUNDATION DATA — Phase 0 only.
 * Describes the platform shell readiness and design tokens without hardcoding any real project data.
 */
export const FOUNDATION_SWATCHES: readonly FoundationSwatch[] = [
  { name: 'Canopy Forest', token: '--re-brand', hex: '#1A3128', role: 'Primary brand & structural contrast' },
  { name: 'Burnished Bronze', token: '--re-accent', hex: '#946F37', role: 'Editorial accents & focus rings' },
  { name: 'Warm Ivory', token: '--re-canvas', hex: '#FAF8F4', role: 'Global page canvas' },
  { name: 'Travertine Stone', token: '--re-surface-muted', hex: '#F2EFE8', role: 'Secondary surface bands' },
  { name: 'Architectural Ink', token: '--re-ink', hex: '#1A1C1A', role: 'Primary typography' },
];

export const PLOT_STATUS_TOKENS: readonly FoundationSwatch[] = [
  { name: 'Available', token: '--re-status-available', hex: '#266047', role: 'Ready for booking' },
  { name: 'Reserved', token: '--re-status-reserved', hex: '#9A6D20', role: 'On hold' },
  { name: 'Sold', token: '--re-status-sold', hex: '#8E3B33', role: 'Allocated' },
  { name: 'Blocked', token: '--re-status-neutral', hex: '#5E6660', role: 'Not released' },
];

export const ARCHITECTURE_CHECKLIST: readonly FoundationCheckItem[] = [
  {
    id: 'core-stack',
    label: 'React 19 + TypeScript + Vite 6',
    detail: 'Strict TS project references, ES2022 build target, chunk splitting configured.',
    status: 'ready',
  },
  {
    id: 'design-system',
    label: 'Tailwind CSS v4 Design System',
    detail: 'Editorial typography, stone/forest palette, spacing, radii, and reduced-motion rules.',
    status: 'ready',
  },
  {
    id: 'motion-stack',
    label: 'GSAP + ScrollTrigger & Framer Motion',
    detail: 'Single-registration plugin helper and MotionConfig reduced-motion wrapper active.',
    status: 'ready',
  },
  {
    id: 'microsite-shell',
    label: 'Reusable App & Microsite Shells',
    detail: 'Data-driven domain schemas and route builders prepared for independent microsites.',
    status: 'ready',
  },
  {
    id: 'supabase-contract',
    label: 'Supabase Integration Contract',
    detail: 'Table/bucket constants and repository interfaces ready; live backend deferred.',
    status: 'deferred',
  },
  {
    id: 'feature-modules',
    label: 'Corporate Site, CMS & Masterplan',
    detail: 'Intentionally deferred until Phase 1+ approval per strict Phase 0 scope.',
    status: 'deferred',
  },
];
