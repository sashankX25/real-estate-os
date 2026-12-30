import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Local Vite dev-server middleware mounting the exact Netlify Functions v2 handlers
 * on `/api/admin/{login,session,logout}` so local testing mirrors Netlify production.
 * Reads DEMO_ADMIN_EMAIL / DEMO_ADMIN_PASSWORD / ADMIN_SESSION_SECRET strictly from process.env.
 */
export function createAdminAuthMiddleware() {
  return async (req, res, next) => {
    const urlPath = (req.url ?? '').split('?')[0];
    let fileName = null;
    if (urlPath === '/api/admin/login') {
      fileName = 'admin-login.mjs';
    } else if (urlPath === '/api/admin/session') {
      fileName = 'admin-session.mjs';
    } else if (urlPath === '/api/admin/logout') {
      fileName = 'admin-logout.mjs';
    }
    if (!fileName) {
      next();
      return;
    }

    try {
      const fileUrl = pathToFileURL(
        path.resolve(process.cwd(), 'netlify', 'functions', fileName),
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
      const webRes = await mod.default(webReq);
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
          error: err instanceof Error ? err.message : 'Local auth middleware error.',
        }),
      );
    }
  };
}
