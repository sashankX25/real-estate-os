import { extractRouteParam, jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import {
  normalizeAndValidateConnectivityDoc,
  rowsToStudioDocument,
} from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/admin/projects/:id/connectivity',
};

export default async function handler(req, context) {
  const projectId =
    context?.params?.id || extractRouteParam(req, '/api/admin/projects/') || '';
  if (!projectId) {
    return jsonResponse({ ok: false, error: 'Project ID is required.' }, 400);
  }

  if (req.method === 'GET') {
    const auth = requireAdminSession(req);
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      const [mapRows, destRows, routeRows] = await Promise.all([
        restRequest(db.config, 'connectivity_maps', {
          query: `select=*&project_id=eq.${encodeURIComponent(projectId)}&limit=1`,
        }),
        restRequest(db.config, 'connectivity_destinations', {
          query: `select=*&project_id=eq.${encodeURIComponent(projectId)}&order=sort_order.asc`,
        }),
        restRequest(db.config, 'connectivity_routes', {
          query: `select=*&project_id=eq.${encodeURIComponent(projectId)}&order=updated_at.asc`,
        }),
      ]);

      const mapRow = Array.isArray(mapRows) ? mapRows[0] : null;
      const doc = mapRow
        ? rowsToStudioDocument(
            mapRow,
            Array.isArray(destRows) ? destRows : [],
            Array.isArray(routeRows) ? routeRows : [],
          )
        : null;

      return jsonResponse({ ok: true, document: doc });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to load connectivity document.' },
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

    try {
      // Load existing site coords to detect site-location moves server-side.
      const existingMapRows = await restRequest(db.config, 'connectivity_maps', {
        query: `select=project_point_x,project_point_y&project_id=eq.${encodeURIComponent(projectId)}&limit=1`,
      });
      const existingMap = Array.isArray(existingMapRows) ? existingMapRows[0] : null;
      const existingSiteCoords = existingMap
        ? { x: Number(existingMap.project_point_x), y: Number(existingMap.project_point_y) }
        : null;

      const validated = normalizeAndValidateConnectivityDoc(
        projectId,
        body?.document || body,
        existingSiteCoords,
      );
      if (!validated.ok) {
        return jsonResponse({ ok: false, error: validated.error }, 400);
      }

      const { artwork, destinations, routes, siteLocationId, flaggedRouteCount } = validated.doc;
      const now = new Date().toISOString();

      await restRequest(db.config, 'connectivity_maps', {
        method: 'POST',
        query: 'on_conflict=project_id',
        body: {
          project_id: projectId,
          artwork_id: artwork.id,
          name: artwork.name,
          storage_bucket: artwork.storageBucket,
          storage_path: artwork.storagePath,
          public_url: artwork.publicUrl,
          mime_type: artwork.mimeType,
          file_size_bytes: artwork.fileSizeBytes,
          width: artwork.width,
          height: artwork.height,
          project_label: artwork.projectLabel,
          site_location_id: siteLocationId,
          needs_site_selection: artwork.needsSiteSelection,
          project_point_x: artwork.projectPoint.x,
          project_point_y: artwork.projectPoint.y,
          primary_corridor_label: artwork.primaryCorridorLabel,
          secondary_corridor_label: artwork.secondaryCorridorLabel,
          ring_road_label: artwork.ringRoadLabel,
          show_regional_inset: artwork.showRegionalInset,
          is_demo_data: artwork.isDemoData,
          updated_at: now,
        },
        prefer: 'resolution=merge-duplicates,return=minimal',
      });

      // Replace project destinations cleanly inside PostgreSQL (unique partial index enforces <=1 site_location).
      await restRequest(db.config, 'connectivity_destinations', {
        method: 'DELETE',
        query: `project_id=eq.${encodeURIComponent(projectId)}`,
        prefer: 'return=minimal',
      });
      if (destinations.length > 0) {
        await restRequest(db.config, 'connectivity_destinations', {
          method: 'POST',
          body: destinations.map((d) => ({
            id: d.id,
            project_id: projectId,
            pin_type: d.pinType,
            name: d.name,
            category: d.category,
            description: d.description,
            icon: d.icon,
            x: d.position.x,
            y: d.position.y,
            distance_km: d.distanceKm,
            drive_time_minutes: d.driveTimeMinutes,
            distance_verified: d.distanceVerified,
            route_id: d.routeId,
            is_demo_data: d.isDemoData,
            sort_order: d.sortOrder,
            updated_at: now,
          })),
          prefer: 'return=minimal',
        });
      }

      // Replace project routes preserving FULL ordered waypoint arrays, smoothing, origin link, and recovery geometry.
      await restRequest(db.config, 'connectivity_routes', {
        method: 'DELETE',
        query: `project_id=eq.${encodeURIComponent(projectId)}`,
        prefer: 'return=minimal',
      });
      if (routes.length > 0) {
        await restRequest(db.config, 'connectivity_routes', {
          method: 'POST',
          body: routes.map((r) => ({
            id: r.id,
            project_id: projectId,
            name: r.name,
            destination_id: r.destinationId,
            origin_site_location_id: r.originSiteLocationId,
            waypoints: r.waypoints,
            previous_waypoints: r.previousWaypoints,
            needs_origin_review: r.needsOriginReview,
            origin_drift_distance: r.originDriftDistance,
            smoothing: r.smoothing,
            smoothing_scale: r.smoothingScale,
            color_token: r.colorToken,
            distance_km: r.distanceKm,
            drive_time_minutes: r.driveTimeMinutes,
            published: r.published,
            is_demo_data: r.isDemoData,
            updated_at: now,
          })),
          prefer: 'return=minimal',
        });
      }

      await restRequest(db.config, 'projects', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(projectId)}`,
        body: { site_location_id: siteLocationId, updated_at: now },
        prefer: 'return=minimal',
      });

      await recordAuditEvent(db.config, {
        entityType: 'connectivity',
        entityId: projectId,
        action: 'save_connectivity_draft',
        actor: auth.session.email,
        metadata: {
          siteLocationId,
          destinationCount: destinations.filter((d) => d.pinType !== 'site_location').length,
          routeCount: routes.length,
          flaggedRouteCount,
        },
      });

      return jsonResponse({
        ok: true,
        document: {
          ...validated.doc,
          artwork: {
            ...artwork,
            imageUrl: artwork.publicUrl || undefined,
          },
        },
        flaggedRouteCount,
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to save connectivity document.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
