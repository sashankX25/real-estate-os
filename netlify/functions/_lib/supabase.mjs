/**
 * Server-side Supabase REST + Storage helper for Netlify Functions v2.
 * Reads credentials strictly from server environment variables (`Netlify.env` -> `process.env`).
 * NEVER uses `VITE_*` prefixes, NEVER falls back to hardcoded keys or browser storage.
 */
import { jsonResponse } from './session.mjs';

export const PUBLIC_MEDIA_BUCKET = 'meraki-public-media';
export const PRIVATE_DOCS_BUCKET = 'meraki-private-docs';

export function readServerEnv(name) {
  const fromNetlify =
    typeof globalThis !== 'undefined' && globalThis.Netlify?.env?.get
      ? globalThis.Netlify.env.get(name)
      : undefined;
  const raw = fromNetlify ?? (typeof process !== 'undefined' ? process.env?.[name] : undefined);
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getSupabaseConfig() {
  const rawUrl = readServerEnv('SUPABASE_URL').replace(/\/+$/, '');
  const serviceRoleKey = readServerEnv('SUPABASE_SERVICE_ROLE_KEY');
  const missing = [];
  if (!rawUrl) missing.push('SUPABASE_URL');
  if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');

  if (missing.length > 0) {
    return {
      configured: false,
      missing,
      error: `Shared Supabase database is not configured. Missing server environment variable(s): ${missing.join(', ')}.`,
    };
  }

  return {
    configured: true,
    url: rawUrl,
    serviceRoleKey,
  };
}

export function requireSupabaseConfig() {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      response: jsonResponse(
        {
          ok: false,
          code: 'DB_NOT_CONFIGURED',
          configured: false,
          missing: cfg.missing,
          error: cfg.error,
        },
        503,
      ),
    };
  }
  return { ok: true, config: cfg };
}

function authHeaders(cfg, extra = {}) {
  return {
    apikey: cfg.serviceRoleKey,
    Authorization: `Bearer ${cfg.serviceRoleKey}`,
    ...extra,
  };
}

/**
 * Performs an authenticated PostgREST request against Supabase `/rest/v1/<table>`.
 */
export async function restRequest(cfg, tablePath, { method = 'GET', query = '', body, prefer } = {}) {
  const url = `${cfg.url}/rest/v1/${tablePath}${query ? `?${query}` : ''}`;
  const headers = authHeaders(cfg, {
    Accept: 'application/json',
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(prefer ? { Prefer: prefer } : {}),
  });

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      data && typeof data === 'object'
        ? data.message || data.error_description || data.error || `Supabase HTTP ${res.status}`
        : `Supabase HTTP ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.details = data;
    throw err;
  }

  return data;
}

export function buildPublicStorageUrl(cfg, bucket, storagePath) {
  const cleanPath = String(storagePath).replace(/^\/+/, '');
  return `${cfg.url}/storage/v1/object/public/${encodeURIComponent(bucket)}/${cleanPath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}

export async function storageUpload(cfg, bucket, storagePath, buffer, contentType, upsert = true) {
  const cleanPath = String(storagePath).replace(/^\/+/, '');
  const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
  const url = `${cfg.url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(cfg, {
      'Content-Type': contentType || 'application/octet-stream',
      'x-upsert': upsert ? 'true' : 'false',
    }),
    body: buffer,
  });

  if (!res.ok) {
    const raw = await res.text();
    let msg = `Storage upload failed (HTTP ${res.status})`;
    try {
      const parsed = JSON.parse(raw);
      msg = parsed.message || parsed.error || msg;
    } catch {
      if (raw) msg = raw.slice(0, 300);
    }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }

  return {
    bucket,
    path: cleanPath,
    publicUrl: bucket === PUBLIC_MEDIA_BUCKET ? buildPublicStorageUrl(cfg, bucket, cleanPath) : null,
  };
}

export async function storageDelete(cfg, bucket, storagePath) {
  const cleanPath = String(storagePath).replace(/^\/+/, '');
  const url = `${cfg.url}/storage/v1/object/${encodeURIComponent(bucket)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: authHeaders(cfg, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefixes: [cleanPath] }),
  });
  if (!res.ok && res.status !== 404) {
    const text = await res.text().catch(() => '');
    throw new Error(`Storage delete failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

export async function storageCreateSignedUrl(cfg, bucket, storagePath, expiresInSeconds = 120) {
  const cleanPath = String(storagePath).replace(/^\/+/, '');
  const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
  const url = `${cfg.url}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${encodedPath}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(cfg, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ expiresIn: expiresInSeconds }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.signedURL) {
    const err = new Error(data?.message || data?.error || `Signed URL failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  const signedPath = data.signedURL.startsWith('http')
    ? data.signedURL
    : `${cfg.url}/storage/v1${data.signedURL.startsWith('/') ? '' : '/'}${data.signedURL}`;
  return signedPath;
}

/**
 * Generates a short-lived Supabase Storage signed upload URL so browsers can PUT
 * large images/PDFs directly to Storage without hitting Netlify's 6 MB body limit.
 */
export async function storageCreateSignedUploadUrl(cfg, bucket, storagePath, upsert = true) {
  const cleanPath = String(storagePath).replace(/^\/+/, '');
  const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
  const url = `${cfg.url}/storage/v1/object/upload/sign/${encodeURIComponent(bucket)}/${encodedPath}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(cfg, {
      'Content-Type': 'application/json',
      ...(upsert ? { 'x-upsert': 'true' } : {}),
    }),
    body: JSON.stringify({}),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.url) {
    const err = new Error(
      data?.message || data?.error || `Signed upload URL failed (HTTP ${res.status})`,
    );
    err.status = res.status;
    throw err;
  }
  const signedUrl = data.url.startsWith('http')
    ? data.url
    : `${cfg.url}/storage/v1${data.url.startsWith('/') ? '' : '/'}${data.url}`;
  return {
    signedUrl,
    token: typeof data.token === 'string' ? data.token : null,
    path: cleanPath,
    bucket,
    publicUrl: bucket === PUBLIC_MEDIA_BUCKET ? buildPublicStorageUrl(cfg, bucket, cleanPath) : null,
  };
}

export async function recordAuditEvent(cfg, { entityType, entityId, action, actor, metadata = {} }) {
  try {
    await restRequest(cfg, 'audit_events', {
      method: 'POST',
      body: {
        id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        entity_type: entityType,
        entity_id: entityId,
        action,
        actor: actor || 'admin',
        metadata,
      },
      prefer: 'return=minimal',
    });
  } catch {
    // Non-fatal audit log write.
  }
}
