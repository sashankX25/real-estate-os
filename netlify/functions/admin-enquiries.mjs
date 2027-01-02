import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/enquiries',
};

function rowToEnquiry(row) {
  return {
    id: row.id,
    projectId: row.project_id || undefined,
    projectName: row.project_name || undefined,
    documentId: row.document_id || undefined,
    documentTitle: row.document_title || undefined,
    masterplanUnitCode: row.masterplan_unit_code || undefined,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email || undefined,
    message: row.message || undefined,
    consentAccepted: Boolean(row.consent_accepted),
    source: row.source,
    status: row.status,
    verificationStatus: row.verification_status || 'none',
    remarks: Array.isArray(row.remarks) ? row.remarks : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export default async function handler(req) {
  if (req.method === 'GET') {
    const auth = requireAdminSession(req);
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      const rows = await restRequest(db.config, 'enquiries', {
        query: 'select=*&order=created_at.desc',
      });
      return jsonResponse({
        ok: true,
        enquiries: (Array.isArray(rows) ? rows : []).map(rowToEnquiry),
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to load enquiries.' },
        502,
      );
    }
  }

  if (req.method === 'PATCH') {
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
    const id = String(body?.id || '').trim();
    if (!id) return jsonResponse({ ok: false, error: 'Enquiry id is required.' }, 400);

    try {
      const existingRows = await restRequest(db.config, 'enquiries', {
        query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      });
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      if (!existing) return jsonResponse({ ok: false, error: 'Enquiry not found.' }, 404);

      const now = new Date().toISOString();
      const patch = { updated_at: now };
      if (body.status) patch.status = String(body.status);
      if (typeof body.remarkText === 'string' && body.remarkText.trim()) {
        const currentRemarks = Array.isArray(existing.remarks) ? existing.remarks : [];
        patch.remarks = [
          ...currentRemarks,
          {
            id: `rem-${Date.now().toString(36)}`,
            author: auth.session.email,
            text: body.remarkText.trim(),
            createdAt: now,
          },
        ];
      }

      const updated = await restRequest(db.config, 'enquiries', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(id)}`,
        body: patch,
        prefer: 'return=representation',
      });
      const row = Array.isArray(updated) ? updated[0] : { ...existing, ...patch };
      return jsonResponse({ ok: true, enquiry: rowToEnquiry(row) });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to update enquiry.' },
        502,
      );
    }
  }

  if (req.method === 'DELETE') {
    const auth = requireAdminSession(req, { checkOrigin: true });
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    const id = new URL(req.url).searchParams.get('id') || '';
    if (!id) return jsonResponse({ ok: false, error: 'Query param id is required.' }, 400);
    try {
      await restRequest(db.config, 'enquiries', {
        method: 'DELETE',
        query: `id=eq.${encodeURIComponent(id)}`,
        prefer: 'return=minimal',
      });
      return jsonResponse({ ok: true, deletedId: id });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to delete enquiry.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
