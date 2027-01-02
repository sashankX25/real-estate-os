import { useEffect, useState } from 'react';
import { DEMO_COMPANY_PROFILE, MICROSITE_PROJECTS, SYLVAN_GROVE_STUDIO_DOCUMENT } from '@/data';
import { clearStudioDocumentAll } from '@/lib/connectivity';
import type {
  CmsEnquiryRecord,
  CmsMediaFolder,
  CmsMediaItem,
  CompanyProfile,
  ConnectivityStudioDocument,
  DocumentDownloadLog,
  LeadSource,
  LeadStatus,
  ProjectDocument,
  ProjectRecord,
} from '@/types';
import {
  deleteCmsMediaBlob,
  getCmsMediaBlob,
  putCmsMediaBlob,
  validateCmsMediaFile,
} from './mediaStore';

/**
 * Planned Supabase tables for Phase 5–6 backend swap.
 * All Phase 4 persistence uses versioned localStorage keys + IndexedDB binary blobs.
 */
export const CMS_SUPABASE_TABLES = {
  projects: 'projects',
  projectDocuments: 'project_documents',
  connectivityMaps: 'connectivity_maps',
  connectivityDestinations: 'connectivity_destinations',
  connectivityRoutes: 'connectivity_routes',
  enquiries: 'enquiries',
  documentDownloads: 'document_downloads',
  mediaAssets: 'media_assets',
  companySettings: 'company_settings',
} as const;

const STORAGE_KEYS = {
  projects: 'reos.cms.v1.projects',
  enquiries: 'reos.cms.v1.enquiries',
  downloads: 'reos.cms.v1.downloads',
  media: 'reos.cms.v1.media',
  company: 'reos.cms.v1.company',
} as const;

const CMS_CHANGE_EVENT = 'reos:cms-updated';

/**
 * Simulated Phase 4 demo OTP code — strictly NOT real verification.
 * Real SMS/OTP verification replaces this in Phase 5 via Supabase / provider integration.
 */
export const SIMULATED_DEMO_OTP_CODE = '482910';

export const MERAKI_BRAND_PRESET: CompanyProfile = {
  id: 'company-meraki',
  legalName: 'Meraki Prop Solutions',
  brandName: 'Meraki Prop Solutions',
  tagline: 'Architecture grounded in land, longevity, and quiet restraint.',
  summary:
    'Curated real estate development, mandate advisory, and interactive project microsites. Configure verified company details inside Admin CMS → Company Settings.',
  metrics: [
    { id: 'area', label: 'Planned & Mandated Area', value: '—', unit: 'Update in CMS' },
    { id: 'families', label: 'Families Advised', value: '—', unit: 'Update in CMS' },
    { id: 'legacy', label: 'Years of Experience', value: '—', unit: 'Update in CMS' },
    { id: 'corridors', label: 'Active Markets', value: '—', unit: 'Update in CMS' },
  ],
  contact: {
    phone: '',
    email: '',
    officeAddress: '',
    socialLinks: [],
  },
  seo: {
    title: 'Meraki Prop Solutions — Real Estate Development & Mandate',
    description:
      'Curated real estate development, mandate advisory, and interactive project microsites by Meraki Prop Solutions.',
  },
  brandPreset: 'meraki',
  isDemoData: true,
};

function notifyCmsUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CMS_CHANGE_EVENT));
}

export function useCmsVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const onUpdate = () => setVersion((v) => v + 1);
    const onStorage = (event: StorageEvent) => {
      if (event.key?.startsWith('reos.cms.v1.') || event.key?.startsWith('reos.connectivity.v1.')) {
        onUpdate();
      }
    };
    window.addEventListener(CMS_CHANGE_EVENT, onUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CMS_CHANGE_EVENT, onUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return version;
}

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): { ok: true } | { ok: false; error: string } {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notifyCmsUpdated();
    return { ok: true };
  } catch (err) {
    const isQuota = err instanceof DOMException && err.name === 'QuotaExceededError';
    return {
      ok: false,
      error: isQuota
        ? 'Browser localStorage quota exceeded.'
        : 'Unable to save CMS data to local browser storage.',
    };
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function slugifyProjectName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function defaultDemoDocumentsForProject(project: ProjectRecord): ProjectDocument[] {
  const now = project.updatedAt || new Date().toISOString();
  const baseUrl = project.masterplanPreview?.downloadUrl;
  const docs: ProjectDocument[] = [
    {
      id: `${project.id}-doc-brochure`,
      projectId: project.id,
      title: `${project.name} — Brochure (Demo)`,
      type: 'brochure',
      accessMode: 'enquiry',
      description: 'Illustrative project overview deck gated behind basic enquiry details.',
      fileName: `${project.slug}-brochure-demo.txt`,
      mimeType: 'text/plain',
      sortOrder: 1,
      updatedAt: now,
      isDemoData: true,
    },
    {
      id: `${project.id}-doc-price-list`,
      projectId: project.id,
      title: `${project.name} — Price Sheet (Demo)`,
      type: 'price-list',
      accessMode: 'otp',
      description: 'Illustrative pricing schedule gated behind simulated OTP verification (demo only).',
      fileName: `${project.slug}-price-sheet-demo.txt`,
      mimeType: 'text/plain',
      sortOrder: 2,
      updatedAt: now,
      isDemoData: true,
    },
    {
      id: `${project.id}-doc-masterplan`,
      projectId: project.id,
      title: `${project.name} — Layout Preview (Demo)`,
      type: 'masterplan',
      accessMode: 'free',
      description: 'Free illustrative masterplan preview sheet for initial exploration.',
      fileName: project.masterplanPreview?.downloadFileName ?? `${project.slug}-layout-demo.webp`,
      publicUrl: baseUrl,
      mimeType: baseUrl?.endsWith('.webp') ? 'image/webp' : 'text/plain',
      sortOrder: 3,
      updatedAt: now,
      isDemoData: true,
    },
  ];
  return docs;
}

function seedProjects(): ProjectRecord[] {
  return MICROSITE_PROJECTS.map((project) => ({
    ...project,
    heroCtaLabel: project.heroCtaLabel ?? 'Enquire Now',
    secondaryCtaLabel: project.secondaryCtaLabel ?? 'Explore Masterplan',
    documents:
      project.documents && project.documents.length > 0
        ? project.documents
        : defaultDemoDocumentsForProject(project),
  }));
}

function seedEnquiries(): CmsEnquiryRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'enq-demo-01',
      projectId: 'demo-sylvan-grove',
      projectName: 'The Sylvan Grove',
      fullName: 'Rohan Deshmukh (Demo)',
      phone: '+91 98000 11223',
      email: 'rohan.demo@example.invalid',
      message: 'Interested in corner plotted inventory and weekend site visit options.',
      consentAccepted: true,
      source: 'microsite-enquiry',
      status: 'new',
      verificationStatus: 'none',
      remarks: [
        {
          id: 'rem-demo-01',
          author: 'Demo Sales Desk',
          text: 'Illustrative seed enquiry — replace or delete in CMS testing.',
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'enq-demo-02',
      projectId: 'demo-sylvan-grove',
      projectName: 'The Sylvan Grove',
      documentId: 'demo-sylvan-grove-doc-price-list',
      documentTitle: 'The Sylvan Grove — Price Sheet (Demo)',
      fullName: 'Ananya Rao (Demo)',
      phone: '+91 98000 44556',
      message: 'Requested price sheet via simulated OTP download gate.',
      consentAccepted: true,
      source: 'document-download',
      status: 'contacted',
      verificationStatus: 'demo-otp-simulated',
      remarks: [],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * Builds a clean isolated default Connectivity Map Studio document for any CMS project.
 * Reuses the flagship demo layout for `demo-sylvan-grove` and creates a blank project-scoped
 * template for newly created or secondary projects so edits never bleed across projects.
 */
export function buildDefaultConnectivityDocForProject(
  project: Pick<ProjectRecord, 'id' | 'name' | 'isDemoData'>,
): ConnectivityStudioDocument {
  if (project.id === SYLVAN_GROVE_STUDIO_DOCUMENT.artwork.projectId) {
    return SYLVAN_GROVE_STUDIO_DOCUMENT;
  }
  const now = new Date().toISOString();
  const siteId = `site-${project.id}`;
  return {
    version: 2,
    artwork: {
      id: `art-${project.id}`,
      projectId: project.id,
      name: `${project.name} — Illustrative Map`,
      width: 960,
      height: 600,
      projectLabel: project.name,
      siteLocationId: siteId,
      projectPoint: { x: 0.48, y: 0.52 },
      primaryCorridorLabel: 'Primary Highway (Demo)',
      secondaryCorridorLabel: 'Arterial Road (Demo)',
      ringRoadLabel: 'Outer Ring Arc (Demo)',
      showRegionalInset: true,
      isDemoData: true,
      updatedAt: now,
    },
    destinations: [
      {
        id: siteId,
        projectId: project.id,
        pinType: 'site_location',
        name: project.name,
        category: 'connectivity',
        icon: 'map-pin',
        position: { x: 0.48, y: 0.52 },
        distanceVerified: false,
        description: 'Primary project site location anchor. All destinations and routes originate here.',
        isDemoData: true,
        updatedAt: now,
      },
      {
        id: `${project.id}-lm-1`,
        projectId: project.id,
        pinType: 'destination',
        name: 'Highway Interchange (Demo)',
        category: 'connectivity',
        icon: 'route',
        position: { x: 0.62, y: 0.5 },
        distanceKm: 2.5,
        driveTimeMinutes: 7,
        distanceVerified: false,
        routeId: `${project.id}-rt-1`,
        description: 'Illustrative starter destination — edit or replace in Connectivity Studio.',
        isDemoData: true,
        updatedAt: now,
      },
    ],
    routes: [
      {
        id: `${project.id}-rt-1`,
        projectId: project.id,
        name: 'Interchange Connector',
        destinationId: `${project.id}-lm-1`,
        originSiteLocationId: siteId,
        smoothing: 'balanced',
        smoothingScale: 1,
        colorToken: 'copper',
        waypoints: [
          { x: 0.48, y: 0.52 },
          { x: 0.55, y: 0.51 },
          { x: 0.62, y: 0.5 },
        ],
        isDemoData: true,
        updatedAt: now,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Projects Repository
// ---------------------------------------------------------------------------
export const ProjectsRepository = {
  list(): ProjectRecord[] {
    const stored = readJson<ProjectRecord[]>(STORAGE_KEYS.projects);
    if (Array.isArray(stored) && stored.length > 0) {
      const seedById = new Map(MICROSITE_PROJECTS.map((p) => [p.id, p]));
      return stored.map((project) => {
        const seed = seedById.get(project.id);
        if (!seed) return project;
        if (project.environmentSection !== undefined && project.amenitiesSection !== undefined) {
          return project;
        }
        return {
          ...project,
          amenitiesSection: project.amenitiesSection ?? seed.amenitiesSection,
          environmentSection: project.environmentSection ?? seed.environmentSection,
        };
      });
    }
    return seedProjects();
  },

  listPublished(): ProjectRecord[] {
    return this.list().filter((p) => p.published && p.status !== 'archived');
  },

  getById(id: string | undefined): ProjectRecord | undefined {
    if (!id) return undefined;
    return this.list().find((p) => p.id === id);
  },

  getBySlug(slug: string | undefined, includeDrafts = false): ProjectRecord | undefined {
    if (!slug) return undefined;
    const pool = includeDrafts ? this.list() : this.listPublished();
    return pool.find((p) => p.slug === slug);
  },

  isSlugUnique(slug: string, excludeProjectId?: string): boolean {
    const norm = slug.trim().toLowerCase();
    if (!norm) return false;
    return !this.list().some(
      (p) => p.slug.toLowerCase() === norm && p.id !== excludeProjectId,
    );
  },

  saveAll(projects: readonly ProjectRecord[]) {
    return writeJson(STORAGE_KEYS.projects, projects);
  },

  upsert(project: ProjectRecord): { ok: true; project: ProjectRecord } | { ok: false; error: string } {
    const normalizedSlug = slugifyProjectName(project.slug || project.name);
    if (!normalizedSlug) {
      return { ok: false, error: 'A valid URL slug is required.' };
    }
    if (!this.isSlugUnique(normalizedSlug, project.id)) {
      return { ok: false, error: `Slug "${normalizedSlug}" is already used by another project.` };
    }

    const updated: ProjectRecord = {
      ...project,
      slug: normalizedSlug,
      updatedAt: new Date().toISOString(),
    };
    const all = this.list();
    const idx = all.findIndex((p) => p.id === updated.id);
    const next = idx >= 0 ? all.map((p, i) => (i === idx ? updated : p)) : [updated, ...all];
    const res = this.saveAll(next);
    if (!res.ok) return res;
    return { ok: true, project: updated };
  },

  createBlank(name: string): { ok: true; project: ProjectRecord } | { ok: false; error: string } {
    const baseSlug = slugifyProjectName(name) || `project-${Date.now().toString(36)}`;
    let slug = baseSlug;
    let suffix = 2;
    while (!this.isSlugUnique(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const id = createId('proj');
    const now = new Date().toISOString();
    const record: ProjectRecord = {
      id,
      slug,
      name: name.trim() || 'Untitled Project',
      subtitle: 'Add a concise architectural positioning line for this project.',
      summary: 'Draft project summary created inside Real Estate OS CMS.',
      overviewParagraphs: ['Add project overview paragraphs in the Highlights & General tabs.'],
      category: 'plotted-development',
      status: 'upcoming',
      locationLabel: 'Location Placeholder',
      startingPriceDisplay: 'Price on Request',
      totalAreaDisplay: 'TBD',
      registrations: [],
      gallery: [],
      highlights: [],
      stats: [],
      amenities: [],
      specifications: [],
      documents: [],
      heroCtaLabel: 'Enquire Now',
      secondaryCtaLabel: 'Explore Masterplan',
      location: {
        addressLine: 'Add verified address in CMS',
        corridorSummary: 'Configure interactive connectivity map in the Connectivity tab.',
        mapPlaceholderNote: 'Illustrative schematic map — edit inside Connectivity Map Studio.',
        landmarks: [],
      },
      seo: {
        title: `${name.trim() || 'Untitled Project'} — Draft | Real Estate OS`,
        description: 'Draft project microsite prepared in CMS.',
        noIndex: true,
      },
      published: false,
      updatedAt: now,
      isDemoData: true,
      featured: false,
    };
    const res = this.saveAll([record, ...this.list()]);
    if (!res.ok) return res;
    return { ok: true, project: record };
  },

  duplicate(id: string): { ok: true; project: ProjectRecord } | { ok: false; error: string } {
    const source = this.getById(id);
    if (!source) return { ok: false, error: 'Project not found.' };
    const newId = createId('proj');
    const baseSlug = `${source.slug}-copy`;
    let slug = baseSlug;
    let suffix = 2;
    while (!this.isSlugUnique(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const copy: ProjectRecord = {
      ...source,
      id: newId,
      slug,
      name: `${source.name} (Copy)`,
      published: false,
      status: source.status === 'archived' ? 'upcoming' : source.status,
      documents: (source.documents ?? []).map((doc) => ({
        ...doc,
        id: createId('doc'),
        projectId: newId,
      })),
      updatedAt: new Date().toISOString(),
    };
    const res = this.saveAll([copy, ...this.list()]);
    if (!res.ok) return res;
    return { ok: true, project: copy };
  },

  setPublished(id: string, published: boolean) {
    const next = this.list().map((p) =>
      p.id === id
        ? {
            ...p,
            published,
            status: published && p.status === 'archived' ? 'ongoing' : p.status,
            updatedAt: new Date().toISOString(),
          }
        : p,
    );
    return this.saveAll(next);
  },

  archive(id: string) {
    const next = this.list().map((p) =>
      p.id === id
        ? { ...p, status: 'archived' as const, published: false, updatedAt: new Date().toISOString() }
        : p,
    );
    return this.saveAll(next);
  },

  async remove(id: string) {
    const next = this.list().filter((p) => p.id !== id);
    const res = this.saveAll(next);
    if (res.ok) {
      await clearStudioDocumentAll(id);
    }
    return res;
  },

  resetSeeds() {
    window.localStorage.removeItem(STORAGE_KEYS.projects);
    notifyCmsUpdated();
  },
};

// ---------------------------------------------------------------------------
// Enquiries Repository
// ---------------------------------------------------------------------------
export const EnquiriesRepository = {
  list(): CmsEnquiryRecord[] {
    const stored = readJson<CmsEnquiryRecord[]>(STORAGE_KEYS.enquiries);
    if (Array.isArray(stored)) return stored;
    return seedEnquiries();
  },

  create(input: {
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
  }): { ok: true; enquiry: CmsEnquiryRecord } | { ok: false; error: string } {
    const now = new Date().toISOString();
    const record: CmsEnquiryRecord = {
      id: createId('enq'),
      projectId: input.projectId,
      projectName: input.projectName,
      documentId: input.documentId,
      documentTitle: input.documentTitle,
      masterplanUnitCode: input.masterplanUnitCode,
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || undefined,
      message: input.message?.trim() || undefined,
      consentAccepted: input.consentAccepted,
      source: input.source,
      status: 'new',
      verificationStatus: input.verificationStatus ?? 'none',
      remarks: [],
      createdAt: now,
      updatedAt: now,
    };
    const res = writeJson(STORAGE_KEYS.enquiries, [record, ...this.list()]);
    if (!res.ok) return res;
    return { ok: true, enquiry: record };
  },

  updateStatus(id: string, status: LeadStatus) {
    const next = this.list().map((e) =>
      e.id === id ? { ...e, status, updatedAt: new Date().toISOString() } : e,
    );
    return writeJson(STORAGE_KEYS.enquiries, next);
  },

  addRemark(id: string, text: string, author = 'Admin (Demo)') {
    const trimmed = text.trim();
    if (!trimmed) return { ok: false as const, error: 'Remark text cannot be empty.' };
    const now = new Date().toISOString();
    const next = this.list().map((e) =>
      e.id === id
        ? {
            ...e,
            remarks: [...e.remarks, { id: createId('rem'), author, text: trimmed, createdAt: now }],
            updatedAt: now,
          }
        : e,
    );
    return writeJson(STORAGE_KEYS.enquiries, next);
  },

  remove(id: string) {
    return writeJson(
      STORAGE_KEYS.enquiries,
      this.list().filter((e) => e.id !== id),
    );
  },
};

// ---------------------------------------------------------------------------
// Document Downloads Log Repository
// ---------------------------------------------------------------------------
export const DocumentDownloadsRepository = {
  list(): DocumentDownloadLog[] {
    const stored = readJson<DocumentDownloadLog[]>(STORAGE_KEYS.downloads);
    return Array.isArray(stored) ? stored : [];
  },

  record(input: Omit<DocumentDownloadLog, 'id' | 'createdAt'>) {
    const entry: DocumentDownloadLog = {
      ...input,
      id: createId('dl'),
      createdAt: new Date().toISOString(),
    };
    return writeJson(STORAGE_KEYS.downloads, [entry, ...this.list()]);
  },
};

// ---------------------------------------------------------------------------
// Media Library Repository (Metadata in localStorage, Binary Blobs in IndexedDB)
// ---------------------------------------------------------------------------
export const MediaLibraryRepository = {
  list(): CmsMediaItem[] {
    const stored = readJson<CmsMediaItem[]>(STORAGE_KEYS.media);
    return Array.isArray(stored) ? stored : [];
  },

  async upload(
    file: File,
    folder: CmsMediaFolder,
    alt = '',
  ): Promise<{ ok: true; item: CmsMediaItem } | { ok: false; error: string }> {
    const checked = await validateCmsMediaFile(file);
    if (!checked.ok) return checked;

    const id = createId('media');
    const savedBlob = await putCmsMediaBlob(id, checked.blob, file.name, checked.mimeType);
    if (!savedBlob.ok) return savedBlob;

    const item: CmsMediaItem = {
      id,
      name: file.name,
      kind: checked.kind,
      mimeType: checked.mimeType,
      sizeBytes: checked.blob.size,
      width: checked.width,
      height: checked.height,
      folder,
      alt: alt.trim() || file.name.replace(/\.[^.]+$/, ''),
      createdAt: new Date().toISOString(),
    };

    const metaRes = writeJson(STORAGE_KEYS.media, [item, ...this.list()]);
    if (!metaRes.ok) {
      await deleteCmsMediaBlob(id);
      return metaRes;
    }
    return { ok: true, item };
  },

  async getBlobUrl(id: string): Promise<string | null> {
    const blob = await getCmsMediaBlob(id);
    return blob ? URL.createObjectURL(blob) : null;
  },

  async getBlob(id: string): Promise<Blob | null> {
    return getCmsMediaBlob(id);
  },

  updateMeta(id: string, patch: Partial<Pick<CmsMediaItem, 'name' | 'alt' | 'folder'>>) {
    const next = this.list().map((m) => (m.id === id ? { ...m, ...patch } : m));
    return writeJson(STORAGE_KEYS.media, next);
  },

  async remove(id: string) {
    const next = this.list().filter((m) => m.id !== id);
    const res = writeJson(STORAGE_KEYS.media, next);
    if (res.ok) {
      await deleteCmsMediaBlob(id);
    }
    return res;
  },
};

// ---------------------------------------------------------------------------
// Company Settings Repository
// ---------------------------------------------------------------------------
function isUntouchedAranyaDefault(profile: CompanyProfile): boolean {
  return (
    profile.id === 'demo-company-01' &&
    profile.brandName === 'Aranya Landmarks' &&
    profile.contact?.email === 'enquiries@demo-example.invalid' &&
    profile.contact?.phone === '+91 00000 00000' &&
    !profile.logo
  );
}

export const CompanySettingsRepository = {
  get(): CompanyProfile {
    const stored = readJson<CompanyProfile>(STORAGE_KEYS.company);
    if (stored && stored.brandName) {
      if (isUntouchedAranyaDefault(stored)) {
        writeJson(STORAGE_KEYS.company, MERAKI_BRAND_PRESET);
        return MERAKI_BRAND_PRESET;
      }
      return stored;
    }
    return DEMO_COMPANY_PROFILE;
  },

  save(profile: CompanyProfile) {
    return writeJson(STORAGE_KEYS.company, profile);
  },

  applyPreset(preset: 'aranya' | 'meraki') {
    return this.save(preset === 'meraki' ? MERAKI_BRAND_PRESET : DEMO_COMPANY_PROFILE);
  },

  reset() {
    window.localStorage.removeItem(STORAGE_KEYS.company);
    notifyCmsUpdated();
  },
};
