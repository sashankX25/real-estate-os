import { extractRouteParam, jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import { rowsToStudioDocument, sanitizePublicDocuments } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/admin/projects/:id/publish',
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

  let body = {};
  try {
    body = await req.json();
  } catch {
    // Optional body.
  }

  try {
    const rows = await restRequest(db.config, 'projects', {
      query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
    });
    const projectRow = Array.isArray(rows) ? rows[0] : null;
    if (!projectRow) {
      return jsonResponse({ ok: false, error: 'Project not found.' }, 404);
    }

    // Load current draft connectivity document from normalized tables atomically into the published snapshot.
    const [mapRows, destRows, routeRows] = await Promise.all([
      restRequest(db.config, 'connectivity_maps', {
        query: `select=*&project_id=eq.${encodeURIComponent(id)}&limit=1`,
      }),
      restRequest(db.config, 'connectivity_destinations', {
        query: `select=*&project_id=eq.${encodeURIComponent(id)}&order=sort_order.asc`,
      }),
      restRequest(db.config, 'connectivity_routes', {
        query: `select=*&project_id=eq.${encodeURIComponent(id)}&order=updated_at.asc`,
      }),
    ]);

    const mapRow = Array.isArray(mapRows) ? mapRows[0] : null;
    const connectivityDoc = mapRow
      ? rowsToStudioDocument(
          mapRow,
          Array.isArray(destRows) ? destRows : [],
          Array.isArray(routeRows) ? routeRows : [],
        )
      : null;

    if (connectivityDoc?.artwork?.needsSiteSelection) {
      return jsonResponse(
        {
          ok: false,
          code: 'SITE_LOCATION_REQUIRED',
          error: 'Select the primary Project Site Location pin in Connectivity before publishing live.',
        },
        400,
      );
    }

    const flaggedRoutes = connectivityDoc
      ? connectivityDoc.routes.filter((r) => r.needsOriginReview)
      : [];
    if (flaggedRoutes.length > 0 && !body?.acknowledgeOriginDrift) {
      return jsonResponse(
        {
          ok: false,
          code: 'ORIGIN_REVIEW_REQUIRED',
          flaggedRouteCount: flaggedRoutes.length,
          flaggedRoutes: flaggedRoutes.map((r) => ({ id: r.id, name: r.name })),
          error: `${flaggedRoutes.length} route(s) have unreviewed origin drift after a site location move. Review them in Connectivity Studio or confirm publishing.`,
        },
        409,
      );
    }

    const now = new Date().toISOString();
    const nextVersion = Number(projectRow.content_version ?? 1) + 1;
    const draftPayload = projectRow.draft_payload || {};
    const nextStatus = projectRow.status === 'archived' ? 'ongoing' : projectRow.status || 'ongoing';

    // Publish sanitized snapshot (private document URLs stripped!).
    const publishedPayload = {
      ...draftPayload,
      id: projectRow.id,
      slug: projectRow.slug,
      name: projectRow.name,
      status: nextStatus,
      published: true,
      documents: sanitizePublicDocuments(draftPayload.documents),
      publishedAt: now,
      contentVersion: nextVersion,
      updatedAt: now,
    };

    const publishedConnectivity = connectivityDoc
      ? {
          ...connectivityDoc,
          routes: connectivityDoc.routes.map((r) => ({
            ...r,
            published: true,
            updatedAt: now,
          })),
        }
      : null;

    // Mark routes as published in normalized table as well.
    if (connectivityDoc && connectivityDoc.routes.length > 0) {
      await restRequest(db.config, 'connectivity_routes', {
        method: 'PATCH',
        query: `project_id=eq.${encodeURIComponent(id)}`,
        body: { published: true, updated_at: now },
        prefer: 'return=minimal',
      });
    }

    const updatedRows = await restRequest(db.config, 'projects', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(id)}`,
      body: {
        status: nextStatus,
        publication_status: 'published',
        published: true,
        site_location_id: connectivityDoc?.artwork?.siteLocationId || projectRow.site_location_id,
        draft_payload: { ...draftPayload, status: nextStatus, published: true, updatedAt: now },
        published_payload: publishedPayload,
        published_connectivity: publishedConnectivity,
        content_version: nextVersion,
        published_at: now,
        updated_at: now,
      },
      prefer: 'return=representation',
    });

    await recordAuditEvent(db.config, {
      entityType: 'project',
      entityId: id,
      action: 'publish',
      actor: auth.session.email,
      metadata: {
        slug: projectRow.slug,
        version: nextVersion,
        destinationCount: connectivityDoc
          ? connectivityDoc.destinations.filter((d) => d.pinType !== 'site_location').length
          : 0,
        routeCount: connectivityDoc ? connectivityDoc.routes.length : 0,
      },
    });

    const updated = Array.isArray(updatedRows) ? updatedRows[0] : projectRow;
    return jsonResponse({
      ok: true,
      project: {
        ...(updated.draft_payload || draftPayload),
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        status: updated.status,
        published: true,
        publicationStatus: 'published',
        hasUnpublishedChanges: false,
        contentVersion: nextVersion,
        publishedAt: now,
        updatedAt: now,
      },
      publishedAt: now,
      contentVersion: nextVersion,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Publishing failed.' },
      502,
    );
  }
}
