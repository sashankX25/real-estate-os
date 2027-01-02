import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/downloads',
};

export default async function handler(req) {
  if (req.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }
  const auth = requireAdminSession(req);
  if (!auth.ok) return auth.response;
  const db = requireSupabaseConfig();
  if (!db.ok) return db.response;

  try {
    const rows = await restRequest(db.config, 'document_downloads', {
      query: 'select=*&order=created_at.desc&limit=200',
    });
    const downloads = (Array.isArray(rows) ? rows : []).map((row) => ({
      id: row.id,
      documentId: row.document_id,
      documentTitle: row.document_title,
      projectId: row.project_id,
      projectName: row.project_name,
      leadId: row.lead_id || undefined,
      fullName: row.full_name || undefined,
      phone: row.phone || undefined,
      accessMode: row.access_mode,
      verificationStatus: row.verification_status,
      source: row.source,
      createdAt: row.created_at,
    }));
    return jsonResponse({ ok: true, downloads });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to load download logs.' },
      502,
    );
  }
}
