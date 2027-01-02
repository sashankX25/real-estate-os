import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/company',
};

const COMPANY_ROW_ID = 'company-meraki';

export default async function handler(req) {
  if (req.method === 'GET') {
    const auth = requireAdminSession(req);
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      const rows = await restRequest(db.config, 'company_settings', {
        query: 'select=*&id=neq.homepage-meraki&limit=1',
      });
      const row = Array.isArray(rows) ? rows[0] : null;
      return jsonResponse({
        ok: true,
        company: row?.draft_payload ?? row?.published_payload ?? null,
        publishedAt: row?.published_at ?? null,
        contentVersion: row?.content_version ?? 1,
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to load company settings.' },
        502,
      );
    }
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const auth = requireAdminSession(req, { checkOrigin: true });
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
    }

    const profile = body?.company || body;
    if (!profile || !profile.brandName) {
      return jsonResponse({ ok: false, error: 'Valid company profile with brandName is required.' }, 400);
    }

    const publish = body?.publish !== false;
    const now = new Date().toISOString();

    try {
      const existingRows = await restRequest(db.config, 'company_settings', {
        query: 'select=id,published_payload,content_version,published_at&id=neq.homepage-meraki&limit=1',
      });
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      const rowId = existing?.id || COMPANY_ROW_ID;
      const nextVersion = Number(existing?.content_version ?? 0) + 1;

      const upsertRow = {
        id: rowId,
        draft_payload: profile,
        published_payload: publish ? profile : existing?.published_payload ?? null,
        content_version: nextVersion,
        published_at: publish ? now : existing?.published_at ?? null,
        updated_at: now,
      };

      await restRequest(db.config, 'company_settings', {
        method: 'POST',
        query: 'on_conflict=id',
        body: upsertRow,
        prefer: 'resolution=merge-duplicates,return=minimal',
      });

      await recordAuditEvent(db.config, {
        entityType: 'company_settings',
        entityId: rowId,
        action: publish ? 'publish' : 'save_draft',
        actor: auth.session.email,
        metadata: { brandName: profile.brandName, version: nextVersion },
      });

      return jsonResponse({
        ok: true,
        company: profile,
        publishedAt: upsertRow.published_at,
        contentVersion: nextVersion,
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to save company settings.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
