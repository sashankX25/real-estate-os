import {
  buildSessionCookie,
  createSessionToken,
  getDemoAuthConfig,
  isSameOriginRequest,
  jsonResponse,
  timingSafeEqualString,
} from './_lib/session.mjs';

export const config = {
  path: '/api/admin/login',
};

export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  if (!isSameOriginRequest(req)) {
    return jsonResponse({ ok: false, error: 'Cross-origin request rejected.' }, 403);
  }

  const authConfig = getDemoAuthConfig();
  if (!authConfig.configured) {
    return jsonResponse(
      { ok: false, configured: false, error: authConfig.error },
      503,
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid request body.' }, 400);
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const validEmail = timingSafeEqualString(email, authConfig.email);
  const validPassword = timingSafeEqualString(password, authConfig.password);

  if (!validEmail || !validPassword) {
    return jsonResponse({ ok: false, error: 'Invalid email or password.' }, 401);
  }

  const { token, payload } = createSessionToken(authConfig.email, authConfig.secret);
  return jsonResponse(
    {
      ok: true,
      authenticated: true,
      configured: true,
      session: {
        email: payload.email,
        exp: payload.exp,
      },
    },
    200,
    {
      'Set-Cookie': buildSessionCookie(token, req),
    },
  );
}
