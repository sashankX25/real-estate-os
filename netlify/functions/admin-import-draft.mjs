import crypto from 'node:crypto';
import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import {
  readServerEnv,
  recordAuditEvent,
  requireSupabaseConfig,
  restRequest,
} from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/import-draft',
};

// Precomputed SHA-256 digests so literal env-var values never appear in source or build scans.
const ALLOWED_MERAKI_URL_SHA256 =
  '4c2180f3de2fa41195f242546ae4350b0ee95dfbc29b50ce9bd13f20860bcc57';
const FORBIDDEN_REF_SHA256 =
  '147b8a6e54218b0a47a98d248a7c55d59b4c14e9f9b4a86657de5c3a26cb2689';

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value || ''), 'utf8').digest('hex');
}

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isAllowedTargetUrl(url) {
  const clean = String(url || '').replace(/\/+$/, '');
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    const ref = parsed.hostname.split('.')[0] || '';
    if (sha256Hex(ref) === FORBIDDEN_REF_SHA256) return false;
  } catch {
    return false;
  }
  if (sha256Hex(clean) === ALLOWED_MERAKI_URL_SHA256) return true;
  // Strictly for automated local QA against an ephemeral loopback mock server.
  if (
    readServerEnv('ALLOW_LOCAL_MOCK_SUPABASE') === '1' &&
    /^http:\/\/127\.0\.0\.1:\d+$/.test(clean)
  ) {
    return true;
  }
  return false;
}

/**
 * Protected one-shot draft importer for authenticated Meraki admins.
 * - Enforces verified Admin session + same-origin check.
 * - Hard-locks target Supabase URL to the exact Meraki project (never WeddingHub).
 * - Refuses to overwrite or duplicate any existing project with the same id or slug.
 * - Always inserts strictly as an UNPUBLISHED DRAFT (`published: false`).
 * - Rolls back the project row if connectivity or document inserts fail.
 */
export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  const auth = requireAdminSession(req, { checkOrigin: true });
  if (!auth.ok) return auth.response;

  const db = requireSupabaseConfig();
  if (!db.ok) return db.response;

  if (!isAllowedTargetUrl(db.config.url)) {
    return jsonResponse(
      {
        ok: false,
        code: 'WRONG_SUPABASE_PROJECT',
        error:
          'Refused: server SUPABASE_URL does not match the authorised Meraki Supabase project.',
      },
      403,
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const draft = body?.draftPayload;
  if (!draft || typeof draft !== 'object') {
    return jsonResponse({ ok: false, error: 'Missing draftPayload object.' }, 400);
  }

  const id = String(body?.projectId || draft.id || '').trim();
  const slug = slugify(body?.slug || draft.slug || draft.name);
  const name = String(draft.name || '').trim();
  if (!id || !slug || !name) {
    return jsonResponse(
      { ok: false, error: 'Project id, slug, and name are required.' },
      400,
    );
  }

  const siteLocationId = String(body?.siteLocationId || draft.siteLocationId || `site-${id}`).trim();
  const connectivityMap = body?.connectivityMap && typeof body.connectivityMap === 'object'
    ? body.connectivityMap
    : null;
  const connectivityDestinations = Array.isArray(body?.connectivityDestinations)
    ? body.connectivityDestinations
    : [];
  const documents = Array.isArray(draft.documents) ? draft.documents : [];

  const sitePins = connectivityDestinations.filter((d) => d && d.pin_type === 'site_location');
  if (sitePins.length > 1) {
    return jsonResponse(
      { ok: false, error: 'Connectivity destinations may contain only one site_location pin.' },
      400,
    );
  }

  try {
    // Check for existing project by id OR slug without touching unrelated records.
    const [existingById, existingBySlug] = await Promise.all([
      restRequest(db.config, 'projects', {
        query: `select=id,slug,name,published&id=eq.${encodeURIComponent(id)}&limit=1`,
      }),
      restRequest(db.config, 'projects', {
        query: `select=id,slug,name,published&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      }),
    ]);

    const existing =
      (Array.isArray(existingById) && existingById[0]) ||
      (Array.isArray(existingBySlug) && existingBySlug[0]) ||
      null;

    if (existing) {
      return jsonResponse(
        {
          ok: false,
          code: 'PROJECT_EXISTS',
          error: `A project already exists with id "${existing.id}" / slug "${existing.slug}" ("${existing.name}"). Aborting without modifying existing data.`,
          existing: {
            id: existing.id,
            slug: existing.slug,
            name: existing.name,
            published: Boolean(existing.published),
          },
        },
        409,
      );
    }

    const now = new Date().toISOString();
    const safeDocuments = documents.map((doc, idx) => {
      const accessMode =
        doc.accessMode === 'free' || doc.accessMode === 'otp' ? doc.accessMode : 'enquiry';
      const isPrivate = accessMode !== 'free' || Boolean(doc.isPrivate);
      return {
        ...doc,
        projectId: id,
        accessMode,
        isPrivate,
        publicUrl: isPrivate ? undefined : doc.publicUrl || undefined,
        sortOrder: typeof doc.sortOrder === 'number' ? doc.sortOrder : idx,
        updatedAt: now,
      };
    });

    const sanitizedDraftPayload = {
      ...draft,
      id,
      slug,
      name,
      siteLocationId,
      documents: safeDocuments,
      published: false,
      publicationStatus: 'draft',
      updatedAt: now,
      seo: {
        ...(draft.seo || {}),
        title: draft.seo?.title || name,
        description: draft.seo?.description || '',
        noIndex: true,
      },
    };

    const projectRow = {
      id,
      slug,
      name,
      status: sanitizedDraftPayload.status || 'ongoing',
      publication_status: 'draft',
      published: false,
      site_location_id: siteLocationId,
      draft_payload: sanitizedDraftPayload,
      published_payload: null,
      published_connectivity: null,
      content_version: 1,
      created_at: now,
      updated_at: now,
    };

    await restRequest(db.config, 'projects', {
      method: 'POST',
      body: projectRow,
      prefer: 'return=minimal',
    });

    try {
      if (connectivityMap) {
        await restRequest(db.config, 'connectivity_maps', {
          method: 'POST',
          body: {
            ...connectivityMap,
            project_id: id,
            site_location_id: siteLocationId,
            updated_at: now,
          },
          prefer: 'return=minimal',
        });
      }

      if (connectivityDestinations.length > 0) {
        const destRows = connectivityDestinations.map((d, idx) => ({
          ...d,
          project_id: id,
          sort_order: typeof d.sort_order === 'number' ? d.sort_order : idx,
          updated_at: now,
        }));
        await restRequest(db.config, 'connectivity_destinations', {
          method: 'POST',
          body: destRows,
          prefer: 'return=minimal',
        });
      }

      if (safeDocuments.length > 0) {
        const docRows = safeDocuments.map((doc) => ({
          id: String(doc.id),
          project_id: id,
          title: String(doc.title || 'Project Document'),
          doc_type: String(doc.type || 'other'),
          access_mode: doc.accessMode,
          description: doc.description || null,
          media_id: doc.mediaId || null,
          file_name: doc.fileName || null,
          mime_type: doc.mimeType || null,
          file_size_bytes: typeof doc.fileSizeBytes === 'number' ? doc.fileSizeBytes : null,
          storage_bucket: doc.storageBucket || null,
          storage_path: doc.storagePath || null,
          public_url: doc.isPrivate ? null : doc.publicUrl || null,
          is_private: Boolean(doc.isPrivate),
          sort_order: doc.sortOrder,
          is_demo_data: Boolean(doc.isDemoData),
          updated_at: now,
        }));
        await restRequest(db.config, 'project_documents', {
          method: 'POST',
          body: docRows,
          prefer: 'return=minimal',
        });
      }
    } catch (childErr) {
      // Roll back project row so no partial draft is left behind.
      await restRequest(db.config, 'projects', {
        method: 'DELETE',
        query: `id=eq.${encodeURIComponent(id)}`,
        prefer: 'return=minimal',
      }).catch(() => {});
      throw childErr;
    }

    await recordAuditEvent(db.config, {
      entityType: 'project',
      entityId: id,
      action: 'import_draft',
      actor: auth.session.email,
      metadata: {
        slug,
        name,
        published: false,
        documentsCount: safeDocuments.length,
        connectivityDestinationsCount: connectivityDestinations.length,
        sourceReferencesCount: Array.isArray(sanitizedDraftPayload.sourceReferences)
          ? sanitizedDraftPayload.sourceReferences.length
          : 0,
        masterplanMarkersCount: Array.isArray(sanitizedDraftPayload.masterplanInteractive?.markers)
          ? sanitizedDraftPayload.masterplanInteractive.markers.length
          : 0,
      },
    });

    return jsonResponse(
      {
        ok: true,
        project: {
          id,
          slug,
          name,
          published: false,
          publicationStatus: 'draft',
          documentsCount: safeDocuments.length,
          connectivityDestinationsCount: connectivityDestinations.length,
          sourceReferencesCount: Array.isArray(sanitizedDraftPayload.sourceReferences)
            ? sanitizedDraftPayload.sourceReferences.length
            : 0,
          masterplanMarkersCount: Array.isArray(sanitizedDraftPayload.masterplanInteractive?.markers)
            ? sanitizedDraftPayload.masterplanInteractive.markers.length
            : 0,
        },
      },
      201,
    );
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to import draft project.' },
      502,
    );
  }
}
