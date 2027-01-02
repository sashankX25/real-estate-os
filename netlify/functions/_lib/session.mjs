import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'meraki_demo_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

/**
 * Reads an environment variable via Netlify's runtime API first, then Node's process.env.
 * Never falls back to hardcoded demo credentials or secrets.
 */
function readEnv(name) {
  const fromNetlify =
    typeof globalThis !== 'undefined' && globalThis.Netlify?.env?.get
      ? globalThis.Netlify.env.get(name)
      : undefined;
  const raw = fromNetlify ?? (typeof process !== 'undefined' ? process.env?.[name] : undefined);
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getDemoAuthConfig() {
  const email = readEnv('DEMO_ADMIN_EMAIL').toLowerCase();
  const password = readEnv('DEMO_ADMIN_PASSWORD');
  const secret = readEnv('ADMIN_SESSION_SECRET');
  const missing = [];
  if (!email) missing.push('DEMO_ADMIN_EMAIL');
  if (!password) missing.push('DEMO_ADMIN_PASSWORD');
  if (!secret) missing.push('ADMIN_SESSION_SECRET');

  if (missing.length > 0) {
    return {
      configured: false,
      missing,
      error: `Demo admin authentication is not configured. Missing server environment variable(s): ${missing.join(', ')}.`,
    };
  }
  if (secret.length < 32) {
    return {
      configured: false,
      missing: ['ADMIN_SESSION_SECRET (min 32 chars)'],
      error: 'ADMIN_SESSION_SECRET must be at least 32 characters long.',
    };
  }

  return {
    configured: true,
    email,
    password,
    secret,
  };
}

function sha256Digest(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

export function timingSafeEqualString(a, b) {
  const digestA = sha256Digest(a);
  const digestB = sha256Digest(b);
  return crypto.timingSafeEqual(digestA, digestB);
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function signPayload(payloadB64, secret) {
  return crypto.createHmac('sha256', secret).update(payloadB64, 'utf8').digest('base64url');
}

export function createSessionToken(email, secret) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    email,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(payloadB64, secret);
  return {
    token: `${payloadB64}.${signature}`,
    payload,
  };
}

export function verifySessionToken(token, config) {
  if (!token || typeof token !== 'string' || !config?.configured) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64, config.secret);
  if (!timingSafeEqualString(providedSig, expectedSig)) return null;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    !payload ||
    typeof payload.email !== 'string' ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec
  ) {
    return null;
  }

  if (!timingSafeEqualString(payload.email.toLowerCase(), config.email)) {
    return null;
  }

  return {
    email: payload.email,
    iat: payload.iat,
    exp: payload.exp,
  };
}

export function parseCookieHeader(cookieHeader) {
  const result = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function isHttpsRequest(req) {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return readEnv('CONTEXT') !== 'dev';
  }
}

export function buildSessionCookie(token, req) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookie(req) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Strict',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

/**
 * Verifies POST requests originate from the same host (CSRF protection paired with SameSite=Strict).
 */
export function isSameOriginRequest(req) {
  const originHeader = req.headers.get('origin');
  const refererHeader = req.headers.get('referer');
  const candidate = originHeader || refererHeader;
  if (!candidate) return true; // Direct non-browser test clients without Origin/Referer

  let requestHost = '';
  const forwardedHost = req.headers.get('x-forwarded-host');
  if (forwardedHost) {
    requestHost = forwardedHost.split(',')[0].trim().toLowerCase();
  } else {
    const hostHeader = req.headers.get('host');
    if (hostHeader) {
      requestHost = hostHeader.trim().toLowerCase();
    } else {
      try {
        requestHost = new URL(req.url).host.toLowerCase();
      } catch {
        return false;
      }
    }
  }

  try {
    const candidateHost = new URL(candidate).host.toLowerCase();
    return candidateHost === requestHost;
  } catch {
    return false;
  }
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function publicJsonResponse(body, etag, status = 200) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
  };
  if (etag) headers.ETag = etag;
  return new Response(JSON.stringify(body), { status, headers });
}

/**
 * Verifies the HMAC-signed HttpOnly admin session cookie (and optional same-origin check for mutations).
 * Returns `{ ok: true, session }` or `{ ok: false, response }`.
 */
export function requireAdminSession(req, { checkOrigin = false } = {}) {
  if (checkOrigin && !isSameOriginRequest(req)) {
    return {
      ok: false,
      response: jsonResponse({ ok: false, error: 'Cross-origin request rejected.' }, 403),
    };
  }
  const config = getDemoAuthConfig();
  if (!config.configured) {
    return {
      ok: false,
      response: jsonResponse(
        { ok: false, configured: false, error: config.error, missing: config.missing },
        503,
      ),
    };
  }
  const cookies = parseCookieHeader(req.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  const session = verifySessionToken(token, config);
  if (!session) {
    return {
      ok: false,
      response: jsonResponse({ ok: false, authenticated: false, error: 'Admin authentication required.' }, 401),
    };
  }
  return { ok: true, session };
}

export function extractRouteParam(req, patternPrefix) {
  const pathname = new URL(req.url).pathname;
  if (!pathname.startsWith(patternPrefix)) return null;
  const rest = pathname.slice(patternPrefix.length).split('/')[0];
  return rest ? decodeURIComponent(rest) : null;
}

