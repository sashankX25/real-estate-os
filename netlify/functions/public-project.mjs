import { extractRouteParam, jsonResponse, publicJsonResponse } from './_lib/session.mjs';
import { requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import { buildPublicProjectPayload } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/public/projects/:slug',
};

export default async function handler(req, context) {
  if (req.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }
  const db = requireSupabaseConfig();
  if (!db.ok) return db.response;

  const slug =
    context?.params?.slug || extractRouteParam(req, '/api/public/projects/') || '';
  if (!slug) {
    return jsonResponse({ ok: false, error: 'Project slug is required.' }, 400);
  }

  try {
    const rows = await restRequest(db.config, 'projects', {
      query: `select=id,slug,name,status,publication_status,published,site_location_id,published_payload,published_connectivity,content_version,published_at,updated_at&slug=eq.${encodeURIComponent(
        slug,
      )}&published=eq.true&status=neq.archived&limit=1`,
    });

    const row = Array.isArray(rows) ? rows[0] : null;
    const project = buildPublicProjectPayload(row);
    if (!project) {
      return jsonResponse(
        { ok: false, code: 'NOT_FOUND', error: `No published project found for "${slug}".` },
        404,
      );
    }

    const etag = `"meraki-proj-${row.id}-v${row.content_version ?? 1}-${row.published_at ?? ''}"`;
    if (req.headers.get('if-none-match') === etag) {
      return new Response(null, {
        status: 304,
        headers: {
          ETag: etag,
          'Cache-Control': 'public, max-age=0, must-revalidate',
        },
      });
    }

    return publicJsonResponse(
      {
        ok: true,
        project,
        connectivity: project.publishedConnectivity,
        contentVersion: row.content_version ?? 1,
        publishedAt: row.published_at,
      },
      etag,
    );
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        code: 'DB_ERROR',
        error: err instanceof Error ? err.message : 'Unable to load published project.',
      },
      502,
    );
  }
}
