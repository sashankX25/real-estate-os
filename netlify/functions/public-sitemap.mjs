import { requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/sitemap.xml',
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getOrigin(req) {
  try {
    const u = new URL(req.url);
    const proto = req.headers.get('x-forwarded-proto') || u.protocol.replace(':', '') || 'https';
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || u.host;
    return `${proto}://${host}`;
  } catch {
    return 'https://merakipropsolutions.com';
  }
}

export default async function handler(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const origin = getOrigin(req);
  const urls = [];

  // Corporate homepage (always indexable).
  let homeLastMod = new Date().toISOString().split('T')[0];

  const db = requireSupabaseConfig();
  if (db.ok) {
    try {
      const [companyRows, hpRows, projRows] = await Promise.all([
        restRequest(db.config, 'company_settings', {
          query: 'select=updated_at,published_at,published_payload&id=neq.homepage-meraki&limit=1',
        }),
        restRequest(db.config, 'company_settings', {
          query: 'select=updated_at,published_at,published_payload&id=eq.homepage-meraki&limit=1',
        }),
        restRequest(db.config, 'projects', {
          query:
            'select=slug,updated_at,published_at,published_payload&published=eq.true&status=neq.archived&order=updated_at.desc',
        }),
      ]);
      const companyRow = Array.isArray(companyRows) ? companyRows[0] : null;
      const legal = companyRow?.published_payload?.legal;
      const legalTs = companyRow?.published_at || companyRow?.updated_at;
      const legalLastMod = legalTs ? String(legalTs).split('T')[0] : homeLastMod;
      if (legal && typeof legal === 'object') {
        const legalMap = [
          ['privacyNotice', '/privacy'],
          ['cookiePolicy', '/cookies'],
          ['termsOfUse', '/terms'],
          ['legalDisclaimer', '/disclaimer'],
          ['grievancePage', '/grievance'],
        ];
        for (const [key, path] of legalMap) {
          if (legal[key]?.published === true && String(legal[key]?.body || '').trim()) {
            urls.push({
              loc: `${origin}${path}`,
              lastmod: legalLastMod,
              changefreq: 'yearly',
              priority: '0.3',
            });
          }
        }
      }

      const hp = Array.isArray(hpRows) ? hpRows[0] : null;
      const hpTs = hp?.published_at || hp?.updated_at;
      if (hpTs) homeLastMod = String(hpTs).split('T')[0];

      const founder = hp?.published_payload?.founder;
      if (founder && founder.enabled === true && String(founder.fullName || '').trim()) {
        urls.push({
          loc: `${origin}/founder`,
          lastmod: homeLastMod,
          changefreq: 'monthly',
          priority: '0.7',
        });
      }

      const allowDemo = process.env.ALLOW_DEMO_PUBLIC === '1';
      const projects = Array.isArray(projRows) ? projRows : [];
      for (const proj of projects) {
        if (!proj?.slug || typeof proj.slug !== 'string') continue;
        if (proj?.published_payload?.isDemoData === true && !allowDemo) continue;
        const cleanSlug = proj.slug.trim();
        if (!cleanSlug) continue;
        const ts = proj.published_at || proj.updated_at || homeLastMod;
        urls.push({
          loc: `${origin}/projects/${encodeURIComponent(cleanSlug)}`,
          lastmod: String(ts).split('T')[0],
          changefreq: 'weekly',
          priority: '0.8',
        });
      }
    } catch {
      // Fall back gracefully to homepage entry only if DB is transiently unreachable.
    }
  }

  const entries = [
    {
      loc: `${origin}/`,
      lastmod: homeLastMod,
      changefreq: 'weekly',
      priority: '1.0',
    },
    ...urls,
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

  return new Response(req.method === 'HEAD' ? null : xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, must-revalidate',
    },
  });
}
