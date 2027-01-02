import { extractRouteParam, jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/projects/:id/unpublish',
};

export default async function handler(req, context) {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }
  const auth = requireAdminSession(req, { checkOrigin: true });
  if (!auth.ok) return auth.response;
  const db = requireSupabaseConfig();
  if (!db.ok) return db.response;

  const id = context?.params?.id || extractRouteParam(req, '/api/admin/projects/') || '';
  if (!id) {
    return jsonResponse({ ok: false, error: 'Project ID is required.' }, 400);
  }

  try {
    const rows = await restRequest(db.config, 'projects', {
      query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
    });
    const projectRow = Array.isArray(rows) ? rows[0] : null;
    if (!projectRow) {
      return jsonResponse({ ok: false, error: 'Project not found.' }, 404);
    }

    const now = new Date().toISOString();
    const nextVersion = Number(projectRow.content_version ?? 1) + 1;

    await restRequest(db.config, 'connectivity_routes', {
      method: 'PATCH',
      query: `project_id=eq.${encodeURIComponent(id)}`,
      body: { published: false, updated_at: now },
      prefer: 'return=minimal',
    });

    const updatedRows = await restRequest(db.config, 'projects', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(id)}`,
      body: {
        published: false,
        publication_status: projectRow.status === 'archived' ? 'archived' : 'unpublished',
        draft_payload: { ...(projectRow.draft_payload || {}), published: false, updatedAt: now },
        content_version: nextVersion,
        updated_at: now,
      },
      prefer: 'return=representation',
    });

    await recordAuditEvent(db.config, {
      entityType: 'project',
      entityId: id,
      action: 'unpublish',
      actor: auth.session.email,
      metadata: { slug: projectRow.slug, version: nextVersion },
    });

    const updated = Array.isArray(updatedRows) ? updatedRows[0] : projectRow;
    return jsonResponse({
      ok: true,
      project: {
        ...(updated.draft_payload || {}),
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        status: updated.status,
        published: false,
        publicationStatus: updated.publication_status,
        contentVersion: nextVersion,
        publishedAt: updated.published_at || undefined,
        updatedAt: now,
      },
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to unpublish project.' },
      502,
    );
  }
}
