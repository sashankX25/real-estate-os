import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import {
  PRIVATE_DOCS_BUCKET,
  PUBLIC_MEDIA_BUCKET,
  requireSupabaseConfig,
  restRequest,
  storageDelete,
  storageUpload,
} from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/media',
};

const ALLOWED_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
]);

const MAX_BYTES = {
  'image/png': 5 * 1024 * 1024,
  'image/jpeg': 5 * 1024 * 1024,
  'image/webp': 5 * 1024 * 1024,
  'image/svg+xml': 2 * 1024 * 1024,
  'application/pdf': 10 * 1024 * 1024,
};

function sanitizeFilename(name) {
  return String(name || 'asset')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'asset';
}

function rowToMediaDto(row) {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    width: row.width ?? undefined,
    height: row.height ?? undefined,
    folder: row.folder,
    alt: row.alt || '',
    focalPoint: row.focal_point || '50% 50%',
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
    publicUrl: row.is_private ? undefined : row.public_url || undefined,
    isPrivate: Boolean(row.is_private),
    createdAt: row.created_at,
  };
}

export default async function handler(req) {
  if (req.method === 'GET') {
    const auth = requireAdminSession(req);
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      const rows = await restRequest(db.config, 'media_assets', {
        query: 'select=*&order=created_at.desc',
      });
      return jsonResponse({
        ok: true,
        items: (Array.isArray(rows) ? rows : []).map(rowToMediaDto),
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to load media library.' },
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

    const mimeType = String(body?.mimeType || '').toLowerCase().trim();
    if (!ALLOWED_MIMES.has(mimeType)) {
      return jsonResponse(
        { ok: false, error: 'Unsupported MIME type. Allowed: PNG, JPG, WEBP, SVG, PDF.' },
        400,
      );
    }

    const dataBase64 = String(body?.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');
    if (!dataBase64) {
      return jsonResponse({ ok: false, error: 'Missing binary data payload.' }, 400);
    }

    let buffer;
    try {
      buffer = Buffer.from(dataBase64, 'base64');
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid base64 payload.' }, 400);
    }
    if (buffer.byteLength <= 0 || buffer.byteLength > MAX_BYTES[mimeType]) {
      return jsonResponse(
        { ok: false, error: `File size exceeds the limit for ${mimeType}.` },
        400,
      );
    }

    const id = body?.id ? String(body.id) : `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const folder = String(body?.folder || (mimeType === 'application/pdf' ? 'documents' : 'projects'));
    const safeName = sanitizeFilename(body?.name || `${id}.bin`);
    const isPrivate = mimeType === 'application/pdf' ? body?.isPrivate !== false : Boolean(body?.isPrivate);
    const bucket = isPrivate ? PRIVATE_DOCS_BUCKET : PUBLIC_MEDIA_BUCKET;
    const storagePath = `${folder}/${id}-${safeName}`;
    const kind = mimeType === 'application/pdf' ? 'document' : mimeType === 'image/svg+xml' ? 'svg' : 'image';
    const now = new Date().toISOString();

    try {
      const uploaded = await storageUpload(db.config, bucket, storagePath, buffer, mimeType, true);
      const row = {
        id,
        name: String(body?.name || safeName),
        kind,
        mime_type: mimeType,
        size_bytes: buffer.byteLength,
        width: typeof body?.width === 'number' ? Math.round(body.width) : null,
        height: typeof body?.height === 'number' ? Math.round(body.height) : null,
        folder,
        alt: String(body?.alt || safeName.replace(/\.[^.]+$/, '')),
        focal_point: String(body?.focalPoint || '50% 50%'),
        storage_bucket: bucket,
        storage_path: uploaded.path,
        public_url: isPrivate ? null : uploaded.publicUrl,
        is_private: isPrivate,
        created_at: now,
        updated_at: now,
      };

      const inserted = await restRequest(db.config, 'media_assets', {
        method: 'POST',
        body: row,
        prefer: 'return=representation',
      });
      const savedRow = Array.isArray(inserted) ? inserted[0] : row;
      return jsonResponse({ ok: true, item: rowToMediaDto(savedRow) }, 201);
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to upload media to Storage.' },
        502,
      );
    }
  }

  if (req.method === 'PATCH') {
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
    const id = String(body?.id || '').trim();
    if (!id) return jsonResponse({ ok: false, error: 'Media id is required.' }, 400);

    const patch = { updated_at: new Date().toISOString() };
    if (typeof body.alt === 'string') patch.alt = body.alt;
    if (typeof body.name === 'string') patch.name = body.name;
    if (typeof body.folder === 'string') patch.folder = body.folder;
    if (typeof body.focalPoint === 'string') patch.focal_point = body.focalPoint;

    try {
      const updated = await restRequest(db.config, 'media_assets', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(id)}`,
        body: patch,
        prefer: 'return=representation',
      });
      const row = Array.isArray(updated) ? updated[0] : null;
      if (!row) return jsonResponse({ ok: false, error: 'Media item not found.' }, 404);
      return jsonResponse({ ok: true, item: rowToMediaDto(row) });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to update media metadata.' },
        502,
      );
    }
  }

  if (req.method === 'DELETE') {
    const auth = requireAdminSession(req, { checkOrigin: true });
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    const url = new URL(req.url);
    const id = url.searchParams.get('id') || '';
    if (!id) return jsonResponse({ ok: false, error: 'Query param id is required.' }, 400);

    try {
      const rows = await restRequest(db.config, 'media_assets', {
        query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      });
      const existing = Array.isArray(rows) ? rows[0] : null;
      await restRequest(db.config, 'media_assets', {
        method: 'DELETE',
        query: `id=eq.${encodeURIComponent(id)}`,
        prefer: 'return=minimal',
      });
      if (existing?.storage_bucket && existing?.storage_path) {
        await storageDelete(db.config, existing.storage_bucket, existing.storage_path).catch(() => {});
      }
      return jsonResponse({ ok: true, deletedId: id });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to delete media.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
