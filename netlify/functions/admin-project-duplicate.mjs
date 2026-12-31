import { extractRouteParam, jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import { rowsToStudioDocument } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/admin/projects/:id/duplicate',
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
  if (!id) return jsonResponse({ ok: false, error: 'Project ID is required.' }, 400);

  try {
    const rows = await restRequest(db.config, 'projects', {
      query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
    });
    const source = Array.isArray(rows) ? rows[0] : null;
    if (!source) return jsonResponse({ ok: false, error: 'Source project not found.' }, 404);

    const newId = `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newSlug = `${source.slug}-copy-${Date.now().toString(36).slice(-4)}`;
    const newSiteId = `site-${newId}`;
    const now = new Date().toISOString();

    const draftPayload = {
      ...(source.draft_payload || {}),
      id: newId,
      slug: newSlug,
      name: `${source.name} (Copy)`,
      status: source.status === 'archived' ? 'upcoming' : source.status,
      published: false,
      siteLocationId: newSiteId,
      documents: ((source.draft_payload?.documents) || []).map((doc, idx) => ({
        ...doc,
        id: `doc-${newId}-${idx}`,
        projectId: newId,
      })),
      updatedAt: now,
    };

    const inserted = await restRequest(db.config, 'projects', {
      method: 'POST',
      body: {
        id: newId,
        slug: newSlug,
        name: draftPayload.name,
        status: draftPayload.status,
        publication_status: 'draft',
        published: false,
        site_location_id: newSiteId,
        draft_payload: draftPayload,
        published_payload: null,
        published_connectivity: null,
        content_version: 1,
        created_at: now,
        updated_at: now,
      },
      prefer: 'return=representation',
    });

    // Clone connectivity map, site location, destinations, and full route geometry with fresh IDs.
    const [mapRows, destRows, routeRows] = await Promise.all([
      restRequest(db.config, 'connectivity_maps', {
        query: `select=*&project_id=eq.${encodeURIComponent(id)}&limit=1`,
      }),
      restRequest(db.config, 'connectivity_destinations', {
        query: `select=*&project_id=eq.${encodeURIComponent(id)}&order=sort_order.asc`,
      }),
      restRequest(db.config, 'connectivity_routes', {
        query: `select=*&project_id=eq.${encodeURIComponent(id)}`,
      }),
    ]);

    const srcDoc = mapRows?.[0]
      ? rowsToStudioDocument(mapRows[0], destRows || [], routeRows || [])
      : null;

    if (srcDoc) {
      const destIdMap = new Map();
      const routeIdMap = new Map();
      for (const d of srcDoc.destinations) {
        destIdMap.set(d.id, d.pinType === 'site_location' ? newSiteId : `dest-${newId}-${Math.random().toString(36).slice(2, 6)}`);
      }
      for (const r of srcDoc.routes) {
        routeIdMap.set(r.id, `rt-${newId}-${Math.random().toString(36).slice(2, 6)}`);
      }

      await restRequest(db.config, 'connectivity_maps', {
        method: 'POST',
        body: {
          project_id: newId,
          artwork_id: `art-${newId}`,
          name: srcDoc.artwork.name,
          storage_bucket: srcDoc.artwork.storageBucket || null,
          storage_path: srcDoc.artwork.storagePath || null,
          public_url: srcDoc.artwork.imageUrl || null,
          mime_type: srcDoc.artwork.mimeType || null,
          file_size_bytes: srcDoc.artwork.fileSizeBytes ?? null,
          width: srcDoc.artwork.width,
          height: srcDoc.artwork.height,
          project_label: draftPayload.name,
          site_location_id: newSiteId,
          needs_site_selection: Boolean(srcDoc.artwork.needsSiteSelection),
          project_point_x: srcDoc.artwork.projectPoint.x,
          project_point_y: srcDoc.artwork.projectPoint.y,
          primary_corridor_label: srcDoc.artwork.primaryCorridorLabel || null,
          secondary_corridor_label: srcDoc.artwork.secondaryCorridorLabel || null,
          ring_road_label: srcDoc.artwork.ringRoadLabel || null,
          show_regional_inset: srcDoc.artwork.showRegionalInset !== false,
          is_demo_data: Boolean(srcDoc.artwork.isDemoData),
          updated_at: now,
        },
        prefer: 'return=minimal',
      });

      if (srcDoc.destinations.length > 0) {
        await restRequest(db.config, 'connectivity_destinations', {
          method: 'POST',
          body: srcDoc.destinations.map((d, idx) => ({
            id: destIdMap.get(d.id),
            project_id: newId,
            pin_type: d.pinType === 'site_location' ? 'site_location' : 'destination',
            name: d.pinType === 'site_location' ? draftPayload.name : d.name,
            category: d.category,
            description: d.description || null,
            icon: d.icon,
            x: d.position.x,
            y: d.position.y,
            distance_km: d.distanceKm ?? null,
            drive_time_minutes: d.driveTimeMinutes ?? null,
            distance_verified: Boolean(d.distanceVerified),
            route_id: d.routeId ? routeIdMap.get(d.routeId) || null : null,
            is_demo_data: Boolean(d.isDemoData),
            sort_order: d.pinType === 'site_location' ? -1 : idx,
            updated_at: now,
          })),
          prefer: 'return=minimal',
        });
      }

      if (srcDoc.routes.length > 0) {
        await restRequest(db.config, 'connectivity_routes', {
          method: 'POST',
          body: srcDoc.routes.map((r) => ({
            id: routeIdMap.get(r.id),
            project_id: newId,
            name: r.name,
            destination_id: r.destinationId ? destIdMap.get(r.destinationId) || null : null,
            origin_site_location_id: newSiteId,
            waypoints: r.waypoints,
            previous_waypoints: r.previousWaypoints || null,
            needs_origin_review: Boolean(r.needsOriginReview),
            origin_drift_distance: r.originDriftDistance ?? 0,
            smoothing: r.smoothing,
            smoothing_scale: r.smoothingScale ?? 1,
            color_token: r.colorToken || 'copper',
            distance_km: r.distanceKm ?? null,
            drive_time_minutes: r.driveTimeMinutes ?? null,
            published: false,
            is_demo_data: Boolean(r.isDemoData),
            updated_at: now,
          })),
          prefer: 'return=minimal',
        });
      }
    }

    await recordAuditEvent(db.config, {
      entityType: 'project',
      entityId: newId,
      action: 'duplicate',
      actor: auth.session.email,
      metadata: { sourceProjectId: id, slug: newSlug },
    });

    const createdRow = Array.isArray(inserted) ? inserted[0] : null;
    return jsonResponse({
      ok: true,
      project: {
        ...draftPayload,
        id: createdRow?.id || newId,
        slug: createdRow?.slug || newSlug,
        publicationStatus: 'draft',
        published: false,
        contentVersion: 1,
        updatedAt: now,
      },
    }, 201);
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to duplicate project.' },
      502,
    );
  }
}
