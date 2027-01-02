import { jsonResponse, requireAdminSession } from './_lib/session.mjs';
import { recordAuditEvent, requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/admin/homepage',
};

const HOMEPAGE_ROW_ID = 'homepage-meraki';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function sanitizeThemeSections(theme) {
  if (!theme || typeof theme !== 'object') return { sections: {} };
  const rawSections = theme.sections && typeof theme.sections === 'object' ? theme.sections : {};
  const sections = {};
  for (const [key, val] of Object.entries(rawSections)) {
    if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
      const low = val.trim().toLowerCase();
      sections[key] =
        low.length === 4 ? `#${low[1]}${low[1]}${low[2]}${low[2]}${low[3]}${low[3]}` : low;
    }
  }
  return {
    ...(typeof theme.presetId === 'string' && theme.presetId.trim()
      ? { presetId: theme.presetId.trim() }
      : {}),
    sections,
  };
}

function sanitizeHomepagePayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const popup = raw.featuredPopup && typeof raw.featuredPopup === 'object' ? raw.featuredPopup : {};
  const delayNum = Number(popup.delaySeconds);
  const clampedDelay = Number.isFinite(delayNum) ? Math.min(60, Math.max(0, Math.round(delayNum))) : 4;
  const validFreq = ['every_visit', 'once_per_session', 'once_per_day'].includes(popup.frequency)
    ? popup.frequency
    : 'once_per_session';

  const rawFounder = raw.founder && typeof raw.founder === 'object' ? raw.founder : null;
  const founder = rawFounder
    ? {
        ...rawFounder,
        enabled: rawFounder.enabled === true,
        showInNav: rawFounder.showInNav !== false,
      }
    : undefined;

  const rawTestimonials =
    raw.testimonials && typeof raw.testimonials === 'object' ? raw.testimonials : null;
  const testimonials = rawTestimonials
    ? {
        ...rawTestimonials,
        enabled: rawTestimonials.enabled === true,
        items: Array.isArray(rawTestimonials.items)
          ? rawTestimonials.items.map((item) => ({
              ...item,
              approved: item?.approved === true,
              permissionConfirmed: item?.permissionConfirmed === true,
              published: item?.published === true,
              featured: item?.featured === true,
            }))
          : [],
      }
    : undefined;

  return {
    ...raw,
    featuredPopup: {
      enabled: popup.enabled === true,
      projectId: typeof popup.projectId === 'string' ? popup.projectId.trim() : '',
      headline: typeof popup.headline === 'string' ? popup.headline : '',
      description: typeof popup.description === 'string' ? popup.description : '',
      imageUrl: typeof popup.imageUrl === 'string' ? popup.imageUrl : '',
      imageAlt: typeof popup.imageAlt === 'string' ? popup.imageAlt : '',
      ctaLabel: typeof popup.ctaLabel === 'string' && popup.ctaLabel.trim() ? popup.ctaLabel.trim() : 'Explore Project',
      delaySeconds: clampedDelay,
      frequency: validFreq,
    },
    ...(founder ? { founder } : {}),
    ...(testimonials ? { testimonials } : {}),
    corporateTheme: sanitizeThemeSections(raw.corporateTheme),
    founderTheme: sanitizeThemeSections(raw.founderTheme),
  };
}

function stableJson(value) {
  if (value === null || value === undefined) return 'null';
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

export default async function handler(req) {
  if (req.method === 'GET') {
    const auth = requireAdminSession(req);
    if (!auth.ok) return auth.response;
    const db = requireSupabaseConfig();
    if (!db.ok) return db.response;

    try {
      const rows = await restRequest(db.config, 'company_settings', {
        query: `select=*&id=eq.${HOMEPAGE_ROW_ID}&limit=1`,
      });
      const row = Array.isArray(rows) ? rows[0] : null;
      const draft = row?.draft_payload ?? row?.published_payload ?? null;
      const published = row?.published_payload ?? null;
      const hasUnpublishedChanges = Boolean(draft) && stableJson(draft) !== stableJson(published);

      return jsonResponse({
        ok: true,
        draft,
        published,
        hasUnpublishedChanges,
        publishedAt: row?.published_at ?? null,
        updatedAt: row?.updated_at ?? null,
        contentVersion: row?.content_version ?? 1,
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to load homepage config.' },
        502,
      );
    }
  }

  if (req.method === 'PUT' || req.method === 'POST') {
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

    const action = body?.action === 'publish' || body?.action === 'revert' ? body.action : 'save-draft';
    const now = new Date().toISOString();

    try {
      const existingRows = await restRequest(db.config, 'company_settings', {
        query: `select=id,draft_payload,published_payload,content_version,published_at&id=eq.${HOMEPAGE_ROW_ID}&limit=1`,
      });
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      const nextVersion = Number(existing?.content_version ?? 0) + 1;

      if (action === 'revert') {
        const reverted = existing?.published_payload ?? null;
        await restRequest(db.config, 'company_settings', {
          method: 'POST',
          query: 'on_conflict=id',
          body: {
            id: HOMEPAGE_ROW_ID,
            draft_payload: reverted,
            published_payload: reverted,
            content_version: nextVersion,
            published_at: existing?.published_at ?? null,
            updated_at: now,
          },
          prefer: 'resolution=merge-duplicates,return=minimal',
        });

        await recordAuditEvent(db.config, {
          entityType: 'homepage_config',
          entityId: HOMEPAGE_ROW_ID,
          action: 'revert_to_published',
          actor: auth.session.email,
          metadata: { version: nextVersion },
        });

        return jsonResponse({
          ok: true,
          draft: reverted,
          published: reverted,
          hasUnpublishedChanges: false,
          publishedAt: existing?.published_at ?? null,
          updatedAt: now,
          contentVersion: nextVersion,
        });
      }

      const homepage = sanitizeHomepagePayload(body?.homepage);
      if (!homepage) {
        return jsonResponse({ ok: false, error: 'Valid homepage payload is required.' }, 400);
      }

      if (action === 'publish' && homepage.featuredPopup.enabled) {
        if (!homepage.featuredPopup.projectId) {
          return jsonResponse(
            { ok: false, error: 'Select a published project before enabling the Featured Project Popup.' },
            400,
          );
        }
        const matched = await restRequest(db.config, 'projects', {
          query: `select=id,published,status&id=eq.${encodeURIComponent(homepage.featuredPopup.projectId)}&limit=1`,
        });
        const proj = Array.isArray(matched) ? matched[0] : null;
        if (!proj || !proj.published || proj.status === 'archived') {
          return jsonResponse(
            { ok: false, error: 'Featured Project Popup can only target a currently published project.' },
            400,
          );
        }
      }

      const isPublish = action === 'publish';
      const upsertRow = {
        id: HOMEPAGE_ROW_ID,
        draft_payload: homepage,
        published_payload: isPublish ? homepage : existing?.published_payload ?? null,
        content_version: nextVersion,
        published_at: isPublish ? now : existing?.published_at ?? null,
        updated_at: now,
      };

      await restRequest(db.config, 'company_settings', {
        method: 'POST',
        query: 'on_conflict=id',
        body: upsertRow,
        prefer: 'resolution=merge-duplicates,return=minimal',
      });

      await recordAuditEvent(db.config, {
        entityType: 'homepage_config',
        entityId: HOMEPAGE_ROW_ID,
        action: isPublish ? 'publish' : 'save_draft',
        actor: auth.session.email,
        metadata: {
          version: nextVersion,
          popupEnabled: homepage.featuredPopup.enabled,
        },
      });

      const publishedOut = upsertRow.published_payload ?? null;
      return jsonResponse({
        ok: true,
        draft: homepage,
        published: publishedOut,
        hasUnpublishedChanges: !isPublish && stableJson(homepage) !== stableJson(publishedOut),
        publishedAt: upsertRow.published_at,
        updatedAt: now,
        contentVersion: nextVersion,
      });
    } catch (err) {
      return jsonResponse(
        { ok: false, error: err instanceof Error ? err.message : 'Unable to save homepage configuration.' },
        502,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
