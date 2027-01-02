import type { ConsentPreferences } from '@/types';

export const CONSENT_STORAGE_KEY = 'reos.consent.v1';
export const CONSENT_VERSION = '2027-01-v1';
export const CONSENT_REVIEW_DAYS = 180;
export const PRIVACY_NOTICE_VERSION = '2027-01-v1';

export interface CookieInventoryEntry {
  readonly name: string;
  readonly provider: string;
  readonly purpose: string;
  readonly type: 'HTTP Cookie' | 'localStorage' | 'sessionStorage' | 'Network Resource';
  readonly duration: string;
  readonly category: 'necessary' | 'preferences' | 'analytics' | 'marketing';
  readonly scope: 'Public' | 'Admin Only';
}

/**
 * Actual first-party storage and network inventory detected in this codebase.
 * Never list fabricated vendors, analytics IDs, or unused cookies.
 */
export const ACTUAL_COOKIE_INVENTORY: readonly CookieInventoryEntry[] = [
  {
    name: 'meraki_admin_session',
    provider: 'First-party (Meraki Prop Solutions)',
    purpose: 'Signed HttpOnly session cookie protecting Admin CMS routes. Never set for public visitors.',
    type: 'HTTP Cookie',
    duration: 'Session / up to configured expiry',
    category: 'necessary',
    scope: 'Admin Only',
  },
  {
    name: 'reos.consent.v1',
    provider: 'First-party (Meraki Prop Solutions)',
    purpose: 'Remembers your cookie and privacy preferences across public pages and microsites.',
    type: 'localStorage',
    duration: 'Up to 180 days (or until changed)',
    category: 'necessary',
    scope: 'Public',
  },
  {
    name: 'reos.popup.v1.session / reos.popup.v1.day',
    provider: 'First-party (Meraki Prop Solutions)',
    purpose: 'Prevents the optional homepage featured project card from appearing repeatedly. Stores project ID and timestamp only (no personal data).',
    type: 'sessionStorage',
    duration: 'Current session / 24 hours',
    category: 'preferences',
    scope: 'Public',
  },
  {
    name: 'reos.enquiry_prompt.v1.*',
    provider: 'First-party (Meraki Prop Solutions)',
    purpose: 'Tracks whether the delayed project enquiry card was shown, closed (7-day quiet period), or submitted (30-day quiet period). Stores timestamps only — never names, phones, or emails.',
    type: 'localStorage',
    duration: 'Session / 7 days / 30 days',
    category: 'preferences',
    scope: 'Public',
  },
  {
    name: 'fonts.googleapis.com / fonts.gstatic.com',
    provider: 'Google Fonts',
    purpose: 'Delivers Cormorant Garamond, Plus Jakarta Sans, and JetBrains Mono webfonts. Does not set tracking cookies; standard request metadata (IP address) is processed by the CDN.',
    type: 'Network Resource',
    duration: 'Browser cache',
    category: 'necessary',
    scope: 'Public',
  },
];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __MERAKI_OPTIONAL_TRACKERS__?: {
      analyticsId?: string;
      googleAdsId?: string;
    };
  }
}

export function getConfiguredGoogleTags(): { analyticsId: string | null; googleAdsId: string | null } {
  const winCfg = typeof window !== 'undefined' ? window.__MERAKI_OPTIONAL_TRACKERS__ : undefined;
  const envGa = (import.meta.env.VITE_GA4_MEASUREMENT_ID as string | undefined)?.trim() || '';
  const envAds = (import.meta.env.VITE_GOOGLE_ADS_ID as string | undefined)?.trim() || '';
  const analyticsId = (winCfg?.analyticsId?.trim() || envGa) || null;
  const googleAdsId = (winCfg?.googleAdsId?.trim() || envAds) || null;
  return { analyticsId, googleAdsId };
}

/**
 * Returns true ONLY when optional tracking technologies (e.g. verified GA4/Ads ID)
 * are genuinely configured on this deployment. Avoids misleading consent prompts
 * when a deployment uses only essential/first-party UI storage.
 */
export function hasOptionalTrackersConfigured(): boolean {
  const { analyticsId, googleAdsId } = getConfiguredGoogleTags();
  return Boolean(analyticsId || googleAdsId);
}

export function readStoredConsent(): ConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    if (!parsed || parsed.version !== CONSENT_VERSION || !parsed.updatedAt) return null;
    const ageMs = Date.now() - Date.parse(parsed.updatedAt);
    if (!Number.isFinite(ageMs) || ageMs > CONSENT_REVIEW_DAYS * 24 * 60 * 60 * 1000) {
      return null;
    }
    return {
      necessary: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      version: CONSENT_VERSION,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function saveStoredConsent(
  prefs: Pick<ConsentPreferences, 'preferences' | 'analytics' | 'marketing'>,
): ConsentPreferences {
  const record: ConsentPreferences = {
    necessary: true,
    preferences: Boolean(prefs.preferences),
    analytics: Boolean(prefs.analytics),
    marketing: Boolean(prefs.marketing),
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Gracefully ignore storage quota / private-mode restrictions.
    }
    applyGoogleConsentMode(record);
    loadConsentedGoogleTags(record);
    window.dispatchEvent(new CustomEvent('meraki:consent-updated', { detail: record }));
  }
  return record;
}

function ensureGtagStub(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer!.push(args);
    };
  }
  return window.gtag;
}

/**
 * Establishes Google Consent Mode v2 default-denied signals BEFORE any optional Google tag loads.
 */
export function initConsentModeDefaults(): void {
  if (typeof window === 'undefined' || !hasOptionalTrackersConfigured()) return;
  const gtag = ensureGtagStub();
  const stored = readStoredConsent();
  gtag('consent', 'default', {
    security_storage: 'granted',
    functionality_storage: 'granted',
    personalization_storage: stored?.preferences ? 'granted' : 'denied',
    analytics_storage: stored?.analytics ? 'granted' : 'denied',
    ad_storage: stored?.marketing ? 'granted' : 'denied',
    ad_user_data: stored?.marketing ? 'granted' : 'denied',
    ad_personalization: stored?.marketing ? 'granted' : 'denied',
    wait_for_update: 500,
  });
  if (stored) {
    loadConsentedGoogleTags(stored);
  }
}

export function applyGoogleConsentMode(record: ConsentPreferences): void {
  if (typeof window === 'undefined' || !hasOptionalTrackersConfigured()) return;
  const gtag = ensureGtagStub();
  gtag('consent', 'update', {
    security_storage: 'granted',
    functionality_storage: 'granted',
    personalization_storage: record.preferences ? 'granted' : 'denied',
    analytics_storage: record.analytics ? 'granted' : 'denied',
    ad_storage: record.marketing ? 'granted' : 'denied',
    ad_user_data: record.marketing ? 'granted' : 'denied',
    ad_personalization: record.marketing ? 'granted' : 'denied',
  });
}

/**
 * Consent-first basic loader: NEVER injects Google Analytics or Ads scripts
 * until the visitor has explicitly granted the matching consent category.
 */
export function loadConsentedGoogleTags(record: ConsentPreferences): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const { analyticsId, googleAdsId } = getConfiguredGoogleTags();
  const idsToLoad: string[] = [];
  if (record.analytics && analyticsId) idsToLoad.push(analyticsId);
  if (record.marketing && googleAdsId) idsToLoad.push(googleAdsId);
  if (idsToLoad.length === 0) return;

  const primaryId = idsToLoad[0];
  if (!document.getElementById('meraki-gtag-script')) {
    const script = document.createElement('script');
    script.id = 'meraki-gtag-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
    document.head.appendChild(script);
  }
  const gtag = ensureGtagStub();
  gtag('js', new Date());
  for (const id of idsToLoad) {
    const loadedKey = `meraki-gtag-cfg-${id}`;
    if (!document.documentElement.dataset[loadedKey]) {
      gtag('config', id, { anonymize_ip: true });
      document.documentElement.dataset[loadedKey] = '1';
    }
  }
}

export function openCookieSettingsModal(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('meraki:open-cookie-settings'));
  }
}
