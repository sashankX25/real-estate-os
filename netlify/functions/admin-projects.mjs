import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import { computeHasUnpublishedChanges } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/admin/projects',
};

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function projectRowToAdminDto(row, latestConnectivityUpdatedAt = null) {
  const payload = row.draft_payload || {};
  return {
    ...payload,
    id: row.id,
    slug: row.slug,
    name: row.name,
    status: row.status,
    published: Boolean(row.published),
    publicationStatus: row.publication_status || (row.published ? 'published' : 'draft'),
    siteLocationId: row.site_location_id || payload.siteLocationId || undefined,
    hasUnpublishedChanges: computeHasUnpublishedChanges(row, latestConnectivityUpdatedAt),
    contentVersion: row.content_version ?? 1,
    publishedAt: row.published_at || undefined,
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
      const [rows, connRows] = await Promise.all([
        restRequest(db.config, 'projects', {
          query: 'select=*&order=updated_at.desc',
        }),
        restRequest(db.config, 'connectivity_maps', {
          query: 'select=project_id,updated_at',
        }).catch(() => []),
      ]);
      const connMap = new Map();
      if (Array.isArray(connRows)) {
        for (const c of connRows) {
          if (c?.project_id) connMap.set(c.project_id, c.updated_at || null);
        }
      }
      const projects = (Array.isArray(rows) ? rows : []).map((r) =>
        projectRowToAdminDto(r, connMap.get(r.id) || null),
      );
      return jsonResponse({ ok: true, projects });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to list projects.' },
        502,
      );
    }
  }

  if (req.method === 'POST') {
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

    const name = String(body?.name || 'Untitled Project').trim();
    const requestedSlug = slugify(body?.slug || name) || `project-${Date.now().toString(36)}`;
    const id = body?.id && typeof body.id === 'string'
      ? body.id.trim()
      : `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();

    try {
      const existingBySlug = await restRequest(db.config, 'projects', {
        query: `select=id&slug=eq.${encodeURIComponent(requestedSlug)}&limit=1`,
      });
      let slug = requestedSlug;
      if (Array.isArray(existingBySlug) && existingBySlug.length > 0 && existingBySlug[0].id !== id) {
        if (body?.requireExactSlug) {
          return jsonResponse(
            { ok: false, error: `Slug "${requestedSlug}" is already used by another project.` },
            409,
          );
        }
        slug = `${requestedSlug}-${Date.now().toString(36).slice(-4)}`;
      }

      const siteLocationId = body?.siteLocationId || `site-${id}`;
      const draftPayload = body?.draftPayload || {
        id,
        slug,
        name,
        subtitle: body?.subtitle || 'Add a concise architectural positioning line for this project.',
        summary: body?.summary || 'Draft project summary created inside Meraki Prop Solutions CMS.',
        overviewParagraphs: body?.overviewParagraphs || ['Add project overview paragraphs in the editor.'],
        category: body?.category || 'plotted-development',
        status: body?.status || 'upcoming',
        locationLabel: body?.locationLabel || 'Location Placeholder',
        startingPriceDisplay: body?.startingPriceDisplay || 'Price on Request',
        totalAreaDisplay: body?.totalAreaDisplay || 'TBD',
        registrations: body?.registrations || [],
        gallery: body?.gallery || [],
        highlights: body?.highlights || [],
        stats: body?.stats || [],
        amenities: body?.amenities || [],
        specifications: body?.specifications || [],
        documents: body?.documents || [],
        heroCtaLabel: body?.heroCtaLabel || 'Enquire Now',
        secondaryCtaLabel: body?.secondaryCtaLabel || 'Explore Masterplan',
        location: body?.location || {
          addressLine: 'Add verified address in CMS',
          corridorSummary: 'Configure interactive connectivity map in the Connectivity tab.',
          mapPlaceholderNote: 'Illustrative schematic map — edit inside Connectivity Map Studio.',
          landmarks: [],
        },
        seo: body?.seo || {
          title: `${name} — Draft | Meraki Prop Solutions`,
          description: 'Draft project microsite prepared in CMS.',
          noIndex: true,
        },
        published: false,
        siteLocationId,
        updatedAt: now,
        isDemoData: body?.isDemoData ?? false,
        featured: Boolean(body?.featured),
      };

      const row = {
        id,
        slug,
        name,
        status: draftPayload.status || 'upcoming',
        publication_status: 'draft',
        published: false,
        site_location_id: siteLocationId,
        draft_payload: { ...draftPayload, id, slug, name, published: false, siteLocationId, updatedAt: now },
        published_payload: null,
        published_connectivity: null,
        content_version: 1,
        created_at: now,
        updated_at: now,
      };

      const inserted = await restRequest(db.config, 'projects', {
        method: 'POST',
        body: row,
        prefer: 'return=representation',
      });

      // Initialize connectivity_maps + mandatory single primary `site_location` pin.
      // Roll back the project row if either fails so no orphaned project lacks a site anchor.
      try {
        await restRequest(db.config, 'connectivity_maps', {
          method: 'POST',
          body: {
            project_id: id,
            artwork_id: `art-${id}`,
            name: `${name} — Illustrative Map`,
            width: 960,
            height: 600,
            project_label: name,
            site_location_id: siteLocationId,
            needs_site_selection: false,
            project_point_x: 0.48,
            project_point_y: 0.52,
            primary_corridor_label: 'Primary Highway',
            secondary_corridor_label: 'Arterial Road',
            ring_road_label: 'Outer Ring Arc',
            show_regional_inset: true,
            is_demo_data: true,
            updated_at: now,
          },
          prefer: 'return=minimal',
        });

        await restRequest(db.config, 'connectivity_destinations', {
          method: 'POST',
          body: {
            id: siteLocationId,
            project_id: id,
            pin_type: 'site_location',
            name,
            category: 'connectivity',
            description: 'Primary project site location anchor. All destinations and routes start here.',
            icon: 'map-pin',
            x: 0.48,
            y: 0.52,
            distance_verified: false,
            is_demo_data: true,
            sort_order: -1,
            updated_at: now,
          },
          prefer: 'return=minimal',
        });
      } catch (initErr) {
        await restRequest(db.config, 'projects', {
          method: 'DELETE',
          query: `id=eq.${encodeURIComponent(id)}`,
          prefer: 'return=minimal',
        }).catch(() => {});
        throw initErr;
      }

      await recordAuditEvent(db.config, {
        entityType: 'project',
        entityId: id,
        action: 'create_draft',
        actor: auth.session.email,
        metadata: { slug, name },
      });

      const createdRow = Array.isArray(inserted) ? inserted[0] : row;
      return jsonResponse({ ok: true, project: projectRowToAdminDto(createdRow, now) }, 201);
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to create project.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
