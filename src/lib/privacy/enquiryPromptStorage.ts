const SESSION_PREFIX = 'reos.enquiry_prompt.v1.session.';
const DISMISS_PREFIX = 'reos.enquiry_prompt.v1.dismiss.';
const SUBMIT_PREFIX = 'reos.enquiry_prompt.v1.submit.';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function normalizeKey(slug: string): string {
  return slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '_') || 'default';
}

/**
 * Returns true if the delayed enquiry prompt is suppressed for this project
 * (already shown this session, dismissed within 7 days, or enquiry submitted within 30 days).
 * NEVER stores any PII.
 */
export function isEnquiryPromptSuppressed(slug: string): boolean {
  if (typeof window === 'undefined') return true;
  const key = normalizeKey(slug);
  try {
    if (window.sessionStorage.getItem(`${SESSION_PREFIX}${key}`) === '1') {
      return true;
    }
  } catch {
    // ignore
  }
  try {
    const dismissRaw = window.localStorage.getItem(`${DISMISS_PREFIX}${key}`);
    if (dismissRaw) {
      const ts = Number(dismissRaw);
      if (Number.isFinite(ts) && Date.now() - ts < SEVEN_DAYS_MS) return true;
    }
    const submitRaw = window.localStorage.getItem(`${SUBMIT_PREFIX}${key}`);
    if (submitRaw) {
      const ts = Number(submitRaw);
      if (Number.isFinite(ts) && Date.now() - ts < THIRTY_DAYS_MS) return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export function markEnquiryPromptShown(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${SESSION_PREFIX}${normalizeKey(slug)}`, '1');
  } catch {
    // ignore
  }
}

export function markEnquiryPromptDismissed(slug: string): void {
  if (typeof window === 'undefined') return;
  const key = normalizeKey(slug);
  try {
    window.sessionStorage.setItem(`${SESSION_PREFIX}${key}`, '1');
    window.localStorage.setItem(`${DISMISS_PREFIX}${key}`, String(Date.now()));
  } catch {
    // ignore
  }
}

export function markProjectEnquirySubmitted(slug: string): void {
  if (typeof window === 'undefined') return;
  const key = normalizeKey(slug);
  try {
    window.sessionStorage.setItem(`${SESSION_PREFIX}${key}`, '1');
    window.localStorage.setItem(`${SUBMIT_PREFIX}${key}`, String(Date.now()));
  } catch {
    // ignore
  }
}
