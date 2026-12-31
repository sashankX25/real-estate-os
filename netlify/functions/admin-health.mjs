import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { getSupabaseConfig, readServerEnv, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/health',
};

/**
 * Protected read-only diagnostics endpoint for verifying runtime env-var presence
 * (booleans ONLY — never returns values or substrings) and live Supabase reachability.
 */
export default async function handler(req) {
  if (req.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'GET' });
  }

  const auth = requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const env = {
    SUPABASE_URL: Boolean(readServerEnv('SUPABASE_URL')),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(readServerEnv('SUPABASE_SERVICE_ROLE_KEY')),
    DEMO_ADMIN_EMAIL: Boolean(readServerEnv('DEMO_ADMIN_EMAIL')),
    DEMO_ADMIN_PASSWORD: Boolean(readServerEnv('DEMO_ADMIN_PASSWORD')),
    ADMIN_SESSION_SECRET: Boolean(readServerEnv('ADMIN_SESSION_SECRET')),
  };

  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    return jsonResponse(
      {
        ok: true,
        env,
        database: {
          reachable: false,
          latencyMs: 0,
          projectsTableOk: false,
          companyTableOk: false,
          error: cfg.error,
        },
        checkedAt: new Date().toISOString(),
      },
      200,
    );
  }

  const startedAt = Date.now();
  let projectsTableOk = false;
  let companyTableOk = false;
  let dbError;

  try {
    await Promise.all([
      restRequest(cfg, 'projects', { query: 'select=id&limit=1' }).then(() => {
        projectsTableOk = true;
      }),
      restRequest(cfg, 'company_settings', { query: 'select=id&limit=1' }).then(() => {
        companyTableOk = true;
      }),
    ]);
  } catch (err) {
    dbError = err instanceof Error ? err.message : 'Unable to reach Supabase database.';
  }

  const latencyMs = Math.max(0, Date.now() - startedAt);
  return jsonResponse({
    ok: true,
    env,
    database: {
      reachable: projectsTableOk && companyTableOk,
      latencyMs,
      projectsTableOk,
      companyTableOk,
      ...(dbError ? { error: dbError } : {}),
    },
    checkedAt: new Date().toISOString(),
  });
}
