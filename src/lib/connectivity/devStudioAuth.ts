/**
 * TEMPORARY DEVELOPMENT-ONLY MOCK AUTHENTICATION.
 *
 * Security rules:
 * - Strictly gated behind `import.meta.env.DEV`.
 * - NOT exported from any public barrel so production builds exclude this module & credentials.
 * - Uses `sessionStorage` only (cleared when browser tab closes).
 * - Phase 5 replaces this with Supabase Auth, secure sessions, and RBAC.
 */

const DEV_SESSION_KEY = 'reos.dev.connectivity_studio.session';
const DEV_EMAIL = 'admin@reos.local';
const DEV_PASSWORD = 'AdminDemo2026!';

export const DEV_AUTH_WARNING = 'DEMO ACCESS — NOT SECURE — DEVELOPMENT ONLY';

export interface DevStudioSession {
  readonly email: string;
  readonly authenticatedAt: string;
}

export function getDevStudioSession(): DevStudioSession | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DEV_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DevStudioSession>;
    if (typeof parsed.email === 'string' && typeof parsed.authenticatedAt === 'string') {
      return { email: parsed.email, authenticatedAt: parsed.authenticatedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function isDevStudioAuthenticated(): boolean {
  return getDevStudioSession() !== null;
}

export function authenticateDevStudio(
  email: string,
  password: string,
): { ok: true; session: DevStudioSession } | { ok: false; error: string } {
  if (!import.meta.env.DEV) {
    return { ok: false, error: 'Development authentication is disabled outside dev mode.' };
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== DEV_EMAIL || password !== DEV_PASSWORD) {
    return {
      ok: false,
      error: 'Invalid demo credentials. Check the development email and password and try again.',
    };
  }
  const session: DevStudioSession = {
    email: DEV_EMAIL,
    authenticatedAt: new Date().toISOString(),
  };
  try {
    window.sessionStorage.setItem(DEV_SESSION_KEY, JSON.stringify(session));
  } catch {
    return { ok: false, error: 'Unable to store temporary session in sessionStorage.' };
  }
  return { ok: true, session };
}

export function logoutDevStudio(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(DEV_SESSION_KEY);
  } catch {
    // Non-fatal cleanup.
  }
}
