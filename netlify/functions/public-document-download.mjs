import { isSameOriginRequest, jsonResponse } from './_lib/session.mjs';
import {
  buildPublicStorageUrl,
  PUBLIC_MEDIA_BUCKET,
  requireSupabaseConfig,
  restRequest,
  storageCreateSignedUrl,
} from './_lib/supabase.mjs';

export const config = {
  path: '/api/public/documents/download',
};

const PHONE_REGEX = /^[+\d][\d\s-]{8,18}\d$/;
const SIMULATED_DEMO_OTP_CODE = '482910';
const ALLOW_SIMULATED_OTP = process.env.ALLOW_SIMULATED_OTP === '1';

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

  const documentId = String(body?.documentId || '').trim();
  const projectId = String(body?.projectId || '').trim();
  if (!documentId || !projectId) {
    return jsonResponse({ ok: false, error: 'projectId and documentId are required.' }, 400);
  }

  try {
    // Confirm the document belongs to a published non-demo project (or look up metadata in project_documents).
    const projectRows = await restRequest(db.config, 'projects', {
      query: `select=id,name,published,status,published_payload&id=eq.${encodeURIComponent(projectId)}&limit=1`,
    });
    const projectRow = Array.isArray(projectRows) ? projectRows[0] : null;
    if (
      !projectRow ||
      !projectRow.published ||
      projectRow.status === 'archived' ||
      (projectRow.published_payload?.isDemoData === true && process.env.ALLOW_DEMO_PUBLIC !== '1')
    ) {
      return jsonResponse({ ok: false, error: 'Document is unavailable for unpublished projects.' }, 404);
    }

    const docRows = await restRequest(db.config, 'project_documents', {
      query: `select=*&id=eq.${encodeURIComponent(documentId)}&project_id=eq.${encodeURIComponent(projectId)}&limit=1`,
    });
    const fallbackDoc = (projectRow.published_payload?.documents || []).find((d) => d.id === documentId);
    const dbDoc = Array.isArray(docRows) ? docRows[0] : null;
    if (!dbDoc && !fallbackDoc) {
      return jsonResponse({ ok: false, error: 'Document not found.' }, 404);
    }

    const accessMode = dbDoc?.access_mode || fallbackDoc?.accessMode || 'enquiry';
    const docTitle = dbDoc?.title || fallbackDoc?.title || 'Project Document';
    const fullName = String(body?.fullName || '').trim();
    const phone = String(body?.phone || '').trim();
    const email = String(body?.email || '').trim();
    let verificationStatus = 'not-required';
    let leadId = null;

    if (accessMode === 'otp' && !ALLOW_SIMULATED_OTP) {
      return jsonResponse(
        {
          ok: false,
          code: 'OTP_NOT_ENABLED',
          error: 'SMS verification is not currently enabled. Please use the enquiry form to request this document.',
        },
        503,
      );
    }

    if (accessMode === 'enquiry' || accessMode === 'otp') {
      if (fullName.length < 2 || !PHONE_REGEX.test(phone)) {
        return jsonResponse(
          { ok: false, error: 'Valid full name and mobile number are required to unlock this document.' },
          400,
        );
      }
      if (accessMode === 'otp') {
        const otp = String(body?.otpCode || '').trim();
        if (otp !== SIMULATED_DEMO_OTP_CODE) {
          return jsonResponse(
            {
              ok: false,
              error: 'Invalid verification code.',
            },
            400,
          );
        }
        verificationStatus = 'demo-otp-simulated';
      } else {
        verificationStatus = 'enquiry-captured';
      }

      leadId = `enq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      await restRequest(db.config, 'enquiries', {
        method: 'POST',
        body: {
          id: leadId,
          project_id: projectId,
          project_name: projectRow.name,
          document_id: documentId,
          document_title: docTitle,
          full_name: fullName,
          phone,
          email: email || null,
          message: `Requested document download: ${docTitle} (${accessMode}).`,
          consent_accepted: true,
          source: 'document-download',
          status: 'new',
          verification_status: verificationStatus === 'demo-otp-simulated' ? 'demo-otp-simulated' : 'none',
          remarks: [],
          created_at: now,
          updated_at: now,
        },
        prefer: 'return=minimal',
      });
    }

    // Resolve download URL before logging free-download completion.
    let downloadUrl = null;
    const bucket = dbDoc?.storage_bucket || fallbackDoc?.storageBucket;
    const path = dbDoc?.storage_path || fallbackDoc?.storagePath;
    if (bucket && path) {
      if (accessMode === 'free' && bucket === PUBLIC_MEDIA_BUCKET) {
        downloadUrl = buildPublicStorageUrl(db.config, bucket, path);
      } else {
        downloadUrl = await storageCreateSignedUrl(db.config, bucket, path, 120);
      }
    } else if (accessMode === 'free' && (dbDoc?.public_url || fallbackDoc?.publicUrl)) {
      downloadUrl = dbDoc?.public_url || fallbackDoc?.publicUrl;
    }

    if (accessMode === 'free' && !downloadUrl) {
      return jsonResponse(
        {
          ok: false,
          code: 'FILE_UNAVAILABLE',
          error: 'This document file is currently unavailable online. Please submit an enquiry to request it.',
        },
        404,
      );
    }

    const dlId = `dl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    await restRequest(db.config, 'document_downloads', {
      method: 'POST',
      body: {
        id: dlId,
        document_id: documentId,
        document_title: docTitle,
        project_id: projectId,
        project_name: projectRow.name,
        lead_id: leadId,
        full_name: fullName || null,
        phone: phone || null,
        access_mode: accessMode,
        verification_status: verificationStatus,
        source: 'document-download',
        created_at: new Date().toISOString(),
      },
      prefer: 'return=minimal',
    });

    return jsonResponse({
      ok: true,
      downloadId: dlId,
      leadId,
      verificationStatus,
      downloadUrl,
      fileName: dbDoc?.file_name || fallbackDoc?.fileName || null,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to process document download.' },
      502,
    );
  }
}
