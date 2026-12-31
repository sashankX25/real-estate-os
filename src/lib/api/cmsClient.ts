import type {
  CmsEnquiryRecord,
  CmsMediaFolder,
  CmsMediaItem,
  CompanyProfile,
  ConnectivityStudioDocument,
  DocumentDownloadLog,
  LeadSource,
  LeadStatus,
  ProjectRecord,
} from '@/types';

export interface ApiErrorResult {
  readonly ok: false;
  readonly status: number;
  readonly code?: string;
  readonly error: string;
  readonly flaggedRoutes?: readonly { readonly id: string; readonly name: string }[];
}

export type ApiResult<T> = ({ readonly ok: true } & T) | ApiErrorResult;

async function parseApiResponse<T>(res: Response): Promise<ApiResult<T>> {
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }
  if (!res.ok || payload.ok === false) {
    return {
      ok: false,
      status: res.status,
      code: typeof payload.code === 'string' ? payload.code : undefined,
      error:
        typeof payload.error === 'string'
          ? payload.error
          : `Request failed (HTTP ${res.status}).`,
      flaggedRoutes: Array.isArray(payload.flaggedRoutes)
        ? (payload.flaggedRoutes as { id: string; name: string }[])
        : undefined,
    };
  }
  return { ...(payload as T), ok: true };
}

async function requestJson<T>(
  url: string,
  init: RequestInit = {},
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
      ...init,
    });
    return await parseApiResponse<T>(res);
  } catch (err) {
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      error:
        err instanceof Error
          ? err.message
          : 'Unable to reach server API. Check your connection and retry.',
    };
  }
}

/** Public read-only APIs (strictly published data, zero draft/private exposure). */
export const PublicCmsApi = {
  getSite() {
    return requestJson<{
      company: CompanyProfile | null;
      projects: ProjectRecord[];
      contentVersion: number;
      generatedAt: string;
    }>('/api/public/site', { cache: 'no-cache' });
  },

  getProject(slug: string) {
    return requestJson<{
      project: ProjectRecord;
      connectivity: ConnectivityStudioDocument | null;
      contentVersion: number;
      publishedAt?: string;
    }>(`/api/public/projects/${encodeURIComponent(slug)}`, { cache: 'no-cache' });
  },

  submitEnquiry(input: {
    projectId?: string;
    projectName?: string;
    documentId?: string;
    documentTitle?: string;
    masterplanUnitCode?: string;
    fullName: string;
    phone: string;
    email?: string;
    message?: string;
    consentAccepted: boolean;
    source: LeadSource;
    verificationStatus?: 'none' | 'demo-otp-simulated';
  }) {
    return requestJson<{
      enquiry: {
        id: string;
        projectId?: string;
        projectName?: string;
        fullName: string;
        referenceId: string;
        createdAt: string;
      };
    }>('/api/public/enquiries', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  requestDocumentDownload(input: {
    projectId: string;
    documentId: string;
    fullName?: string;
    phone?: string;
    email?: string;
    otpCode?: string;
  }) {
    return requestJson<{
      downloadId: string;
      leadId: string | null;
      verificationStatus: string;
      downloadUrl: string | null;
      fileName: string | null;
    }>('/api/public/documents/download', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
};

/** Protected Admin APIs (require server-verified HttpOnly HMAC admin session cookie). */
export const AdminCmsApi = {
  listProjects() {
    return requestJson<{ projects: ProjectRecord[] }>('/api/admin/projects', { cache: 'no-store' });
  },

  getProject(id: string) {
    return requestJson<{ project: ProjectRecord }>(
      `/api/admin/projects/${encodeURIComponent(id)}`,
      { cache: 'no-store' },
    );
  },

  createProject(input: Partial<ProjectRecord> & { name: string }) {
    return requestJson<{ project: ProjectRecord }>('/api/admin/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  saveProjectDraft(id: string, project: ProjectRecord) {
    return requestJson<{ project: ProjectRecord }>(
      `/api/admin/projects/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ project }),
      },
    );
  },

  publishProject(id: string, options?: { acknowledgeOriginDrift?: boolean }) {
    return requestJson<{
      project: ProjectRecord;
      publishedAt: string;
      contentVersion: number;
    }>(`/api/admin/projects/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
      body: JSON.stringify(options ?? {}),
    });
  },

  unpublishProject(id: string) {
    return requestJson<{ project: ProjectRecord }>(
      `/api/admin/projects/${encodeURIComponent(id)}/unpublish`,
      { method: 'POST' },
    );
  },

  duplicateProject(id: string) {
    return requestJson<{ project: ProjectRecord }>(
      `/api/admin/projects/${encodeURIComponent(id)}/duplicate`,
      { method: 'POST' },
    );
  },

  deleteProject(id: string) {
    return requestJson<{ deletedId: string }>(
      `/api/admin/projects/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },

  getConnectivity(projectId: string) {
    return requestJson<{ document: ConnectivityStudioDocument | null }>(
      `/api/admin/projects/${encodeURIComponent(projectId)}/connectivity`,
      { cache: 'no-store' },
    );
  },

  saveConnectivity(projectId: string, document: ConnectivityStudioDocument) {
    return requestJson<{
      document: ConnectivityStudioDocument;
      flaggedRouteCount: number;
    }>(`/api/admin/projects/${encodeURIComponent(projectId)}/connectivity`, {
      method: 'PUT',
      body: JSON.stringify({ document }),
    });
  },

  listMedia() {
    return requestJson<{ items: CmsMediaItem[] }>('/api/admin/media', { cache: 'no-store' });
  },

  uploadMedia(input: {
    id?: string;
    name: string;
    mimeType: string;
    dataBase64: string;
    folder: CmsMediaFolder;
    alt?: string;
    width?: number;
    height?: number;
    focalPoint?: string;
    isPrivate?: boolean;
  }) {
    return requestJson<{ item: CmsMediaItem }>('/api/admin/media', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateMediaMeta(
    id: string,
    patch: Partial<Pick<CmsMediaItem, 'name' | 'alt' | 'folder' | 'focalPoint'>>,
  ) {
    return requestJson<{ item: CmsMediaItem }>('/api/admin/media', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
  },

  deleteMedia(id: string) {
    return requestJson<{ deletedId: string }>(
      `/api/admin/media?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },

  getCompany() {
    return requestJson<{
      company: CompanyProfile | null;
      publishedAt: string | null;
      contentVersion: number;
    }>('/api/admin/company', { cache: 'no-store' });
  },

  saveCompany(company: CompanyProfile, publish = true) {
    return requestJson<{
      company: CompanyProfile;
      publishedAt: string | null;
      contentVersion: number;
    }>('/api/admin/company', {
      method: 'PUT',
      body: JSON.stringify({ company, publish }),
    });
  },

  listEnquiries() {
    return requestJson<{ enquiries: CmsEnquiryRecord[] }>('/api/admin/enquiries', {
      cache: 'no-store',
    });
  },

  updateEnquiry(id: string, patch: { status?: LeadStatus; remarkText?: string }) {
    return requestJson<{ enquiry: CmsEnquiryRecord }>('/api/admin/enquiries', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
  },

  listDownloads() {
    return requestJson<{ downloads: DocumentDownloadLog[] }>('/api/admin/downloads', {
      cache: 'no-store',
    });
  },

  migrateLocal(payload: {
    company?: CompanyProfile | null;
    projects?: readonly ProjectRecord[];
    connectivityDocs?: ReadonlyArray<{
      projectId: string;
      doc: ConnectivityStudioDocument;
      artworkBase64?: string | null;
      artworkMimeType?: string | null;
      publishIfProjectLive?: boolean;
    }>;
    overwriteExisting?: boolean;
  }) {
    return requestJson<{
      report: {
        companyMigrated: boolean;
        projectsImported: number;
        projectsSkipped: number;
        connectivityImported: number;
        artworksUploaded: number;
        warnings: string[];
      };
    }>('/api/admin/migrate-local', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export async function fileToBase64(file: Blob): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}
