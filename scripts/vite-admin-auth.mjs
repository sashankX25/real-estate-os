import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Local Vite dev-server middleware mounting ALL Netlify Functions v2 handlers
 * under `/api/admin/*` and `/api/public/*` so local testing mirrors production identically.
 */
function matchFunctionRoute(urlPath) {
  if (urlPath === '/api/admin/login') return { file: 'admin-login.mjs', params: {} };
  if (urlPath === '/api/admin/session') return { file: 'admin-session.mjs', params: {} };
  if (urlPath === '/api/admin/logout') return { file: 'admin-logout.mjs', params: {} };
  if (urlPath === '/api/admin/health') return { file: 'admin-health.mjs', params: {} };
  if (urlPath === '/api/admin/projects') return { file: 'admin-projects.mjs', params: {} };
  if (urlPath === '/api/admin/media') return { file: 'admin-media.mjs', params: {} };
  if (urlPath === '/api/admin/company') return { file: 'admin-company.mjs', params: {} };
  if (urlPath === '/api/admin/homepage') return { file: 'admin-homepage.mjs', params: {} };
  if (urlPath === '/api/admin/enquiries') return { file: 'admin-enquiries.mjs', params: {} };
  if (urlPath === '/api/admin/downloads') return { file: 'admin-downloads.mjs', params: {} };
  if (urlPath === '/api/admin/migrate-local') return { file: 'admin-migrate-local.mjs', params: {} };
  if (urlPath === '/api/admin/import-draft') return { file: 'admin-import-draft.mjs', params: {} };

  if (urlPath === '/api/public/site') return { file: 'public-site.mjs', params: {} };
  if (urlPath === '/sitemap.xml') return { file: 'public-sitemap.mjs', params: {} };
  if (urlPath === '/api/public/enquiries') return { file: 'public-enquiries.mjs', params: {} };
  if (urlPath === '/api/public/documents/download') {
    return { file: 'public-document-download.mjs', params: {} };
  }

  let m = urlPath.match(/^\/api\/public\/projects\/([^/]+)$/);
  if (m) return { file: 'public-project.mjs', params: { slug: decodeURIComponent(m[1]) } };

  m = urlPath.match(/^\/api\/admin\/projects\/([^/]+)\/publish$/);
  if (m) return { file: 'admin-project-publish.mjs', params: { id: decodeURIComponent(m[1]) } };

  m = urlPath.match(/^\/api\/admin\/projects\/([^/]+)\/unpublish$/);
  if (m) return { file: 'admin-project-unpublish.mjs', params: { id: decodeURIComponent(m[1]) } };

  m = urlPath.match(/^\/api\/admin\/projects\/([^/]+)\/duplicate$/);
  if (m) return { file: 'admin-project-duplicate.mjs', params: { id: decodeURIComponent(m[1]) } };

  m = urlPath.match(/^\/api\/admin\/projects\/([^/]+)\/connectivity$/);
  if (m) return { file: 'admin-connectivity.mjs', params: { id: decodeURIComponent(m[1]) } };

  m = urlPath.match(/^\/api\/admin\/projects\/([^/]+)$/);
  if (m) return { file: 'admin-project-item.mjs', params: { id: decodeURIComponent(m[1]) } };

  return null;
}

export function createAdminAuthMiddleware() {
  return async (req, res, next) => {
    const urlPath = (req.url ?? '').split('?')[0];
    const match = matchFunctionRoute(urlPath);
    if (!match) {
      next();
      return;
    }

    try {
      const fileUrl = pathToFileURL(
        path.resolve(process.cwd(), 'netlify', 'functions', match.file),
      ).href;
      const mod = await import(fileUrl);
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const rawBody = Buffer.concat(chunks);
      const headers = new Headers();
      for (const [key, val] of Object.entries(req.headers)) {
        if (typeof val === 'string') headers.set(key, val);
        else if (Array.isArray(val)) headers.set(key, val.join(', '));
      }
      const protocol = headers.get('x-forwarded-proto') || 'http';
      const host = headers.get('host') || 'localhost:5173';
      const webReq = new Request(`${protocol}://${host}${req.url}`, {
        method: req.method || 'GET',
        headers,
        body: req.method && !['GET', 'HEAD'].includes(req.method) ? rawBody : undefined,
      });
      const webRes = await mod.default(webReq, { params: match.params });
      res.statusCode = webRes.status;
      webRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const buf = Buffer.from(await webRes.arrayBuffer());
      res.end(buf);
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          ok: false,
          error: err instanceof Error ? err.message : 'Local API middleware error.',
        }),
      );
    }
  };
}
