import { isSameOriginRequest, jsonResponse } from './_lib/session.mjs';
import { requireSupabaseConfig, restRequest } from './_lib/supabase.mjs';

export const config = {
  path: '/api/public/enquiries',
};

const PHONE_REGEX = /^[+\d][\d\s-]{8,18}\d$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
  }
  if (!isSameOriginRequest(req)) {
    return jsonResponse({ ok: false, error: 'Cross-origin request rejected.' }, 403);
  }
  const db = requireSupabaseConfig();
  if (!db.ok) return db.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  // Honeypot spam trap — silently succeed without storing spam submissions.
  if (typeof body?.website === 'string' && body.website.trim().length > 0) {
    return jsonResponse(
      {
        ok: true,
        enquiry: {
          id: 'ignored',
          referenceId: 'MPS-RECEIVED',
          fullName: 'Visitor',
          createdAt: new Date().toISOString(),
        },
      },
      200,
    );
  }

  const fullName = String(body?.fullName || '').trim().slice(0, 120);
  const phone = String(body?.phone || '').trim().slice(0, 24);
  const email = String(body?.email || '').trim().slice(0, 160);
  const message = body?.message ? String(body.message).trim().slice(0, 1500) : null;
  if (fullName.length < 2) {
    return jsonResponse({ ok: false, error: 'Please enter your full name (at least 2 characters).' }, 400);
  }
  if (!PHONE_REGEX.test(phone)) {
    return jsonResponse({ ok: false, error: 'Enter a valid phone number (10–15 digits).' }, 400);
  }
  if (email && !EMAIL_REGEX.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }
  if (body?.consentAccepted !== true) {
    return jsonResponse(
      { ok: false, error: 'Please confirm permission for us to respond to your enquiry.' },
      400,
    );
  }

  const id = `enq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const noticeVersion = String(body?.consentNoticeVersion || '2027-01-v1').trim().slice(0, 40);
  const sourcePage = String(body?.sourcePage || '').trim().slice(0, 180);
  const projectSlug = String(body?.projectSlug || '').trim().slice(0, 120);
  const marketingOptIn = body?.marketingOptIn === true;

  // Store structured consent metadata inside existing `remarks` JSONB array (no SQL migration needed).
  const consentMeta = {
    id: `consent-${id}`,
    author: 'system:privacy',
    createdAt: now,
    text: `Privacy notice ${noticeVersion} accepted${sourcePage ? ` on ${sourcePage}` : ''}${
      projectSlug ? ` (project: ${projectSlug})` : ''
    }. Separate marketing updates opt-in: ${marketingOptIn ? 'YES' : 'NO'}.`,
  };

  const row = {
    id,
    project_id: body?.projectId ? String(body.projectId).slice(0, 120) : null,
    project_name: body?.projectName ? String(body.projectName).slice(0, 160) : null,
    document_id: body?.documentId ? String(body.documentId).slice(0, 120) : null,
    document_title: body?.documentTitle ? String(body.documentTitle).slice(0, 160) : null,
    masterplan_unit_code: body?.masterplanUnitCode ? String(body.masterplanUnitCode).slice(0, 60) : null,
    full_name: fullName,
    phone,
    email: email || null,
    message,
    consent_accepted: true,
    source: String(body?.source || 'corporate-contact').slice(0, 64),
    status: 'new',
    verification_status:
      body?.verificationStatus === 'demo-otp-simulated' ? 'demo-otp-simulated' : 'none',
    remarks: [consentMeta],
    created_at: now,
    updated_at: now,
  };

  try {
    await restRequest(db.config, 'enquiries', {
      method: 'POST',
      body: row,
      prefer: 'return=minimal',
    });
    return jsonResponse(
      {
        ok: true,
        enquiry: {
          id,
          projectId: row.project_id ?? undefined,
          projectName: row.project_name ?? undefined,
          fullName: row.full_name,
          referenceId: `MPS-${id.slice(-6).toUpperCase()}`,
          createdAt: now,
        },
      },
      201,
    );
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to record enquiry.',
      },
      502,
    );
  }
}
