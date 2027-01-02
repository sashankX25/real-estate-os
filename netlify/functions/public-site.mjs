import { publicJsonResponse, jsonResponse } from './_lib/session.mjs';
import { requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import { buildPublicProjectSummary } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/public/site',
};

function sanitizePublicHomepage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = { ...raw };

  // Never expose disabled/unpublished founder drafts or empty founder objects publicly.
  if (!raw.founder || raw.founder.enabled !== true || !String(raw.founder.fullName || '').trim()) {
    out.founder = { enabled: false, showInNav: false };
  }

  // Strictly expose ONLY approved + permission-confirmed + published testimonials; strip internal notes!
  if (raw.testimonials && typeof raw.testimonials === 'object') {
    const publicItems = (Array.isArray(raw.testimonials.items) ? raw.testimonials.items : [])
      .filter(
        (item) =>
          item &&
          item.approved === true &&
          item.permissionConfirmed === true &&
          item.published === true &&
          String(item.quote || '').trim() &&
          String(item.name || '').trim(),
      )
      .map(({ sourceNote: _note, permissionConfirmed: _perm, ...safe }) => safe);
    out.testimonials = {
      ...raw.testimonials,
      enabled: raw.testimonials.enabled === true && publicItems.length > 0,
      items: publicItems,
    };
  }

  // Never expose internal sourceNote on homepage stats either.
  if (Array.isArray(raw.stats)) {
    out.stats = raw.stats.map(({ sourceNote: _note, ...safe }) => safe);
  }

  return out;
}

export default async function handler(req) {
  if (req.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }
  const db = requireSupabaseConfig();
  if (!db.ok) return db.response;

  try {
    const [companyRows, homepageRows, projectRows] = await Promise.all([
      restRequest(db.config, 'company_settings', {
        query: 'select=id,published_payload,content_version,published_at,updated_at&id=neq.homepage-meraki&limit=1',
      }),
      restRequest(db.config, 'company_settings', {
        query: 'select=id,published_payload,content_version,published_at,updated_at&id=eq.homepage-meraki&limit=1',
      }),
      restRequest(db.config, 'projects', {
        query:
          'select=id,slug,name,status,publication_status,published,published_payload,published_at,content_version,updated_at&published=eq.true&status=neq.archived&order=updated_at.desc',
      }),
    ]);

    const companyRow = Array.isArray(companyRows) ? companyRows[0] : null;
    const homepageRow = Array.isArray(homepageRows) ? homepageRows[0] : null;
    const company = companyRow?.published_payload ?? null;
    const homepage = sanitizePublicHomepage(homepageRow?.published_payload ?? null);
    const projects = (Array.isArray(projectRows) ? projectRows : [])
      .map(buildPublicProjectSummary)
      .filter(Boolean);

    const versionToken = `${companyRow?.content_version ?? 0}-${homepageRow?.content_version ?? 0}-${projects
      .map((p) => `${p.id}:${p.contentVersion ?? 1}`)
      .join(',')}`;
    const etag = `"meraki-site-${Buffer.from(versionToken).toString('base64url').slice(0, 24)}"`;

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
        company,
        homepage,
        projects,
        contentVersion: companyRow?.content_version ?? 1,
        generatedAt: new Date().toISOString(),
      },
      etag,
    );
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        code: 'DB_ERROR',
        error: err instanceof Error ? err.message : 'Unable to load public site data.',
      },
      502,
    );
  }
}
