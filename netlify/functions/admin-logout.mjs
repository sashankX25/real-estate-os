import {
  buildClearSessionCookie,
  isSameOriginRequest,
  jsonResponse,
} from './_lib/session.mjs';

export const config = {
  path: '/api/admin/logout',
};

export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  if (!isSameOriginRequest(req)) {
    return jsonResponse({ ok: false, error: 'Cross-origin request rejected.' }, 403);
  }

  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': buildClearSessionCookie(req) },
  );
}
