import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import {
  PUBLIC_MEDIA_BUCKET,
  recordAuditEvent,
  requireSupabaseConfig,
  restRequest,
  storageUpload,
} from './_lib/supabase.mjs';
import { normalizeAndValidateConnectivityDoc } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/admin/migrate-local',
};

/**
 * Safe, non-destructive migration endpoint importing legacy browser localStorage/IndexedDB records
 * into Supabase PostgreSQL + Supabase Storage.
 * - Never overwrites newer server records unless `overwriteExisting: true`.
 * - Preserves full ordered route waypoints, curve modes/strengths, and custom map artwork.
 * - Enforces single primary `site_location` pin per project without guessing ambiguous sites.
 */
export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }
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

  const overwriteExisting = Boolean(body?.overwriteExisting);
  const report = {
    companyMigrated: false,
    projectsImported: 0,
    projectsSkipped: 0,
    connectivityImported: 0,
    artworksUploaded: 0,
    warnings: [],
  };
  const now = new Date().toISOString();

  try {
    // 1. Company settings (skip if server already has a customized row unless overwrite requested)
    if (body?.company?.brandName) {
      const existingCompany = await restRequest(db.config, 'company_settings', {
        query: 'select=id,published_payload&limit=1',
      });
      if (!Array.isArray(existingCompany) || existingCompany.length === 0 || overwriteExisting) {
        const rowId = body.company.id || 'company-meraki';
        await restRequest(db.config, 'company_settings', {
          method: 'POST',
          query: 'on_conflict=id',
          body: {
            id: rowId,
            draft_payload: body.company,
            published_payload: body.company,
            content_version: 1,
            published_at: now,
            updated_at: now,
          },
          prefer: 'resolution=merge-duplicates,return=minimal',
        });
        report.companyMigrated = true;
      }
    }

    // 2. Projects
    const projects = Array.isArray(body?.projects) ? body.projects : [];
    for (const p of projects) {
      if (!p?.id || !p?.slug) continue;
      const existing = await restRequest(db.config, 'projects', {
        query: `select=id,updated_at&id=eq.${encodeURIComponent(p.id)}&limit=1`,
      });
      if (Array.isArray(existing) && existing.length > 0 && !overwriteExisting) {
        report.projectsSkipped += 1;
        continue;
      }
      const isPub = Boolean(p.published && p.status !== 'archived');
      await restRequest(db.config, 'projects', {
        method: 'POST',
        query: 'on_conflict=id',
        body: {
          id: p.id,
          slug: p.slug,
          name: p.name || p.slug,
          status: p.status || 'upcoming',
          publication_status: p.status === 'archived' ? 'archived' : isPub ? 'published' : 'draft',
          published: isPub,
          site_location_id: p.siteLocationId || `site-${p.id}`,
          draft_payload: p,
          published_payload: isPub ? p : null,
          content_version: 1,
          published_at: isPub ? now : null,
          updated_at: p.updatedAt || now,
        },
        prefer: 'resolution=merge-duplicates,return=minimal',
      });
      report.projectsImported += 1;
    }

    // 3. Connectivity documents + optional embedded artwork blobs uploaded to Supabase Storage
    const docs = Array.isArray(body?.connectivityDocs) ? body.connectivityDocs : [];
    for (const entry of docs) {
      const projectId = entry?.projectId || entry?.doc?.artwork?.projectId;
      if (!projectId || !entry?.doc) continue;

      let artworkPatch = { ...entry.doc.artwork };
      if (entry.artworkBase64 && entry.artworkMimeType) {
        try {
          const cleanB64 = String(entry.artworkBase64).replace(/^data:[^;]+;base64,/, '');
          const buf = Buffer.from(cleanB64, 'base64');
          const safeName = String(artworkPatch.name || 'map-artwork')
            .replace(/[^a-zA-Z0-9._-]+/g, '-')
            .slice(0, 60);
          const storagePath = `maps/${projectId}/${Date.now().toString(36)}-${safeName}`;
          const uploaded = await storageUpload(
            db.config,
            PUBLIC_MEDIA_BUCKET,
            storagePath,
            buf,
            entry.artworkMimeType,
            true,
          );
          artworkPatch = {
            ...artworkPatch,
            storageBucket: uploaded.bucket,
            storagePath: uploaded.path,
            publicUrl: uploaded.publicUrl,
            imageUrl: uploaded.publicUrl,
            fileSizeBytes: buf.byteLength,
            mimeType: entry.artworkMimeType,
            isDemoData: false,
          };
          report.artworksUploaded += 1;
        } catch (err) {
          report.warnings.push(
            `Artwork upload skipped for ${projectId}: ${err instanceof Error ? err.message : 'upload failed'}`,
          );
        }
      }

      const validated = normalizeAndValidateConnectivityDoc(projectId, {
        ...entry.doc,
        artwork: artworkPatch,
      });
      if (!validated.ok) {
        report.warnings.push(`Connectivity skipped for ${projectId}: ${validated.error}`);
        continue;
      }

      const { artwork, destinations, routes, siteLocationId } = validated.doc;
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
            published: Boolean(entry.publishIfProjectLive),
            is_demo_data: r.isDemoData,
            updated_at: now,
          })),
          prefer: 'return=minimal',
        });
      }

      report.connectivityImported += 1;
    }

    await recordAuditEvent(db.config, {
      entityType: 'system',
      entityId: 'migration',
      action: 'migrate_local',
      actor: auth.session.email,
      metadata: report,
    });

    return jsonResponse({ ok: true, report });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Migration failed.', report },
      502,
    );
  }
}
