import {
  buildClearSessionCookie,
  getDemoAuthConfig,
  jsonResponse,
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from './_lib/session.mjs';

export const config = {
  path: '/api/admin/session',
};

export default async function handler(req) {
  if (req.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'GET' });
  }

  const authConfig = getDemoAuthConfig();
  if (!authConfig.configured) {
    return jsonResponse(
      {
        ok: true,
        authenticated: false,
        configured: false,
        error: authConfig.error,
      },
      200,
    );
  }

  const cookies = parseCookieHeader(req.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  const verified = verifySessionToken(token, authConfig);

  if (!verified) {
    const headers = token ? { 'Set-Cookie': buildClearSessionCookie(req) } : {};
    return jsonResponse(
      {
        ok: true,
        authenticated: false,
        configured: true,
      },
      200,
      headers,
    );
  }

  return jsonResponse({
    ok: true,
    authenticated: true,
    configured: true,
    session: {
      email: verified.email,
      exp: verified.exp,
    },
  });
}
