import { extractRouteParam, jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';
import { computeHasUnpublishedChanges } from './_lib/connectivityDomain.mjs';

export const config = {
  path: '/api/admin/projects/:id',
};

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function rowToDto(row, latestConnectivityUpdatedAt = null) {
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

async function fetchConnectivityUpdatedAt(cfg, projectId) {
  try {
    const rows = await restRequest(cfg, 'connectivity_maps', {
      query: `select=updated_at&project_id=eq.${encodeURIComponent(projectId)}&limit=1`,
    });
    return Array.isArray(rows) && rows[0]?.updated_at ? rows[0].updated_at : null;
  } catch {
    return null;
  }
}

async function syncProjectDocuments(cfg, projectId, documents) {
  if (!Array.isArray(documents)) return;
  const now = new Date().toISOString();
  await restRequest(cfg, 'project_documents', {
    method: 'DELETE',
    query: `project_id=eq.${encodeURIComponent(projectId)}`,
    prefer: 'return=minimal',
  });
  if (documents.length === 0) return;

  const rows = documents.map((doc, idx) => {
    const isPrivate = doc.accessMode === 'enquiry' || doc.accessMode === 'otp';
    return {
      id: String(doc.id),
      project_id: projectId,
      title: String(doc.title || 'Project Document'),
      doc_type: String(doc.type || 'other'),
      access_mode: doc.accessMode === 'free' || doc.accessMode === 'otp' ? doc.accessMode : 'enquiry',
      description: doc.description || null,
      media_id: doc.mediaId || null,
      file_name: doc.fileName || null,
      mime_type: doc.mimeType || null,
      file_size_bytes: typeof doc.fileSizeBytes === 'number' ? doc.fileSizeBytes : null,
      storage_bucket: doc.storageBucket || null,
      storage_path: doc.storagePath || null,
      public_url: isPrivate ? null : doc.publicUrl || null,
      is_private: isPrivate,
      sort_order: typeof doc.sortOrder === 'number' ? doc.sortOrder : idx,
      is_demo_data: Boolean(doc.isDemoData),
      updated_at: now,
    };
  });

  await restRequest(cfg, 'project_documents', {
    method: 'POST',
    body: rows,
    prefer: 'return=minimal',
  });
}

export default async function handler(req, context) {
  const id = context?.params?.id || extractRouteParam(req, '/api/admin/projects/') || '';
  if (!id) {
    return jsonResponse({ ok: false, error: 'Project ID is required.' }, 400);
  }

  if (req.method === 'GET') {
    const auth = requireAdminSession(req);
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      const [rows, connUpdatedAt] = await Promise.all([
        restRequest(db.config, 'projects', {
          query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
        }),
        fetchConnectivityUpdatedAt(db.config, id),
      ]);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) return jsonResponse({ ok: false, error: 'Project not found.' }, 404);
      return jsonResponse({ ok: true, project: rowToDto(row, connUpdatedAt) });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to fetch project.' },
        502,
      );
    }
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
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

    try {
      const existingRows = await restRequest(db.config, 'projects', {
        query: `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      });
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      if (!existing) return jsonResponse({ ok: false, error: 'Project not found.' }, 404);

      const input = body?.project || body;
      const slug = slugify(input.slug || input.name || existing.slug);
      if (!slug) {
        return jsonResponse({ ok: false, error: 'A valid URL slug is required.' }, 400);
      }

      if (slug !== existing.slug) {
        const conflict = await restRequest(db.config, 'projects', {
          query: `select=id&slug=eq.${encodeURIComponent(slug)}&id=neq.${encodeURIComponent(id)}&limit=1`,
        });
        if (Array.isArray(conflict) && conflict.length > 0) {
          return jsonResponse(
            { ok: false, error: `Slug "${slug}" is already used by another project.` },
            409,
          );
        }
      }

      const now = new Date().toISOString();
      const nextStatus = input.status || existing.status || 'upcoming';
      const {
        sanitizeEnquiryPromptConfig,
        sanitizeHexColor,
        sanitizeSectionStylesMap,
        sanitizeThemeSections,
      } = await import('./_lib/themeSanitizer.mjs');
      let cleanTheme = input.theme ?? existing.draft_payload?.theme;
      if (cleanTheme && typeof cleanTheme === 'object') {
        const cleanPrimary = sanitizeHexColor(cleanTheme.primaryColor);
        const cleanAccent = sanitizeHexColor(cleanTheme.accentColor);
        const cleanSurface = sanitizeHexColor(cleanTheme.surfaceColor);
        cleanTheme = {
          ...cleanTheme,
          ...(cleanPrimary ? { primaryColor: cleanPrimary } : {}),
          ...(cleanAccent ? { accentColor: cleanAccent } : {}),
          ...(cleanSurface ? { surfaceColor: cleanSurface } : {}),
          ...(typeof cleanTheme.typographyPresetId === 'string' && cleanTheme.typographyPresetId.trim()
            ? { typographyPresetId: cleanTheme.typographyPresetId.trim() }
            : {}),
          sectionBackgrounds: sanitizeThemeSections(cleanTheme.sectionBackgrounds),
          sectionStyles: sanitizeSectionStylesMap(cleanTheme.sectionStyles),
        };
      }
      const cleanEnquiryPrompt =
        input.enquiryPrompt !== undefined
          ? sanitizeEnquiryPromptConfig(input.enquiryPrompt)
          : existing.draft_payload?.enquiryPrompt;
      const draftPayload = {
        ...(existing.draft_payload || {}),
        ...input,
        ...(cleanTheme ? { theme: cleanTheme } : {}),
        ...(cleanEnquiryPrompt !== undefined ? { enquiryPrompt: cleanEnquiryPrompt } : {}),
        id,
        slug,
        name: String(input.name || existing.name).trim(),
        status: nextStatus,
        // Never allow PUT draft save to overwrite live published flag silently; use /publish or /unpublish.
        published: Boolean(existing.published),
        siteLocationId: input.siteLocationId || existing.site_location_id,
        updatedAt: now,
      };

      const nextPubStatus =
        nextStatus === 'archived'
          ? 'archived'
          : existing.published
            ? 'published'
            : existing.publication_status === 'unpublished'
              ? 'unpublished'
              : 'draft';

      const patchBody = {
        slug,
        name: draftPayload.name,
        status: nextStatus,
        publication_status: nextPubStatus,
        ...(nextStatus === 'archived' ? { published: false } : {}),
        site_location_id: draftPayload.siteLocationId || existing.site_location_id,
        draft_payload: draftPayload,
        updated_at: now,
      };

      const updatedRows = await restRequest(db.config, 'projects', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(id)}`,
        body: patchBody,
        prefer: 'return=representation',
      });

      if (Array.isArray(input.documents)) {
        await syncProjectDocuments(db.config, id, input.documents);
      }

      await recordAuditEvent(db.config, {
        entityType: 'project',
        entityId: id,
        action: nextStatus === 'archived' ? 'archive' : 'save_draft',
        actor: auth.session.email,
        metadata: { slug, name: draftPayload.name },
      });

      const [updated, connUpdatedAt] = await Promise.all([
        Promise.resolve(Array.isArray(updatedRows) ? updatedRows[0] : { ...existing, ...patchBody }),
        fetchConnectivityUpdatedAt(db.config, id),
      ]);
      return jsonResponse({ ok: true, project: rowToDto(updated, connUpdatedAt) });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to save project draft.' },
        502,
      );
    }
  }

  if (req.method === 'DELETE') {
    const auth = requireAdminSession(req, { checkOrigin: true });
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      await restRequest(db.config, 'projects', {
        method: 'DELETE',
        query: `id=eq.${encodeURIComponent(id)}`,
        prefer: 'return=minimal',
      });
      await recordAuditEvent(db.config, {
        entityType: 'project',
        entityId: id,
        action: 'delete',
        actor: auth.session.email,
      });
      return jsonResponse({ ok: true, deletedId: id });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to delete project.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
