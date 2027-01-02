import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Surface } from '@/components/ui';
import { useDocumentMeta } from '@/hooks';
import { AdminCmsApi, fileToBase64 } from '@/lib/api/cmsClient';
import { MERAKI_BRAND_PRESET, ProjectsRepository } from '@/lib/cms';
import { getArtworkBlob, artworkBlobKeyForProject, loadStudioDocumentLocal } from '@/lib/connectivity';
import type { CompanyProfile, ConnectivityStudioDocument } from '@/types';
import { LegalSettingsPanel } from '@/components/admin/LegalSettingsPanel';
import { MediaPickerModal } from './AdminMediaLibraryPage';

export function AdminSettingsPage() {
  useDocumentMeta({
    title: 'Company Settings — Meraki Prop Solutions CMS',
    description: 'Manage shared brand identity, contact details, social links, SEO, and legacy local data migration.',
  });

  const [company, setCompany] = useState<CompanyProfile>(MERAKI_BRAND_PRESET);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void AdminCmsApi.getCompany().then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setFeedback({ kind: 'error', text: res.error });
      } else if (res.company) {
        setCompany(res.company);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const inputClass =
    'mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  const handleSave = async (override?: CompanyProfile) => {
    const target = override ?? { ...company, brandPreset: 'custom' as const };
    setSaving(true);
    const res = await AdminCmsApi.saveCompany(target, true);
    setSaving(false);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setCompany(res.company);
    setFeedback({
      kind: 'success',
      text: 'Saved and published company settings to the shared database.',
    });
  };

  const applyMerakiPreset = () => {
    setCompany(MERAKI_BRAND_PRESET);
    void handleSave(MERAKI_BRAND_PRESET);
  };

  const collectLegacyLocalBundle = async () => {
    const localProjects = ProjectsRepository.list();
    let localCompany: CompanyProfile | null = null;
    try {
      const raw = window.localStorage.getItem('reos.cms.v1.company');
      if (raw) localCompany = JSON.parse(raw) as CompanyProfile;
    } catch {
      localCompany = null;
    }

    const connectivityDocs: Array<{
      projectId: string;
      doc: ConnectivityStudioDocument;
      artworkBase64?: string | null;
      artworkMimeType?: string | null;
      publishIfProjectLive?: boolean;
    }> = [];

    for (const p of localProjects) {
      const hasSaved = Boolean(
        window.localStorage.getItem(`reos.connectivity.v1.${p.id}.artwork`) ||
          window.localStorage.getItem(`reos.connectivity.v1.${p.id}.destinations`) ||
          window.localStorage.getItem(`reos.connectivity.v1.${p.id}.routes`),
      );
      if (!hasSaved) continue;
      const fallback: ConnectivityStudioDocument = {
        version: 2,
        artwork: {
          id: `art-${p.id}`,
          projectId: p.id,
          name: `${p.name} Map`,
          width: 960,
          height: 600,
          projectLabel: p.name,
          projectPoint: { x: 0.46, y: 0.52 },
          isDemoData: Boolean(p.isDemoData),
          updatedAt: new Date().toISOString(),
        },
        destinations: [],
        routes: [],
      };
      const doc = loadStudioDocumentLocal(p.id, fallback);
      let artworkBase64: string | null = null;
      let artworkMimeType: string | null = null;
      const blobKey = doc.artwork.artworkBlobKey || artworkBlobKeyForProject(p.id);
      const blob = await getArtworkBlob(blobKey);
      if (blob) {
        artworkBase64 = await fileToBase64(blob);
        artworkMimeType = blob.type || doc.artwork.mimeType || 'image/png';
      }
      connectivityDocs.push({
        projectId: p.id,
        doc,
        artworkBase64,
        artworkMimeType,
        publishIfProjectLive: Boolean(p.published && p.status !== 'archived'),
      });
    }

    return { company: localCompany, projects: localProjects, connectivityDocs };
  };

  const handleDownloadBackup = async () => {
    const bundle = await collectLegacyLocalBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meraki-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({
      kind: 'success',
      text: `Downloaded backup (${bundle.projects.length} projects, ${bundle.connectivityDocs.length} connectivity maps).`,
    });
  };

  const handleMigrateToSharedDb = async () => {
    setMigrating(true);
    try {
      const bundle = await collectLegacyLocalBundle();
      const res = await AdminCmsApi.migrateLocal({ ...bundle, overwriteExisting: false });
      if (!res.ok) {
        setFeedback({ kind: 'error', text: res.error });
        return;
      }
      const r = res.report;
      setFeedback({
        kind: 'success',
        text: `Migrated ${r.projectsImported} project(s), skipped ${r.projectsSkipped} existing, imported ${r.connectivityImported} connectivity map(s), uploaded ${r.artworksUploaded} custom artwork image(s). Local browser records were preserved untouched.${
          r.warnings.length ? ` Warnings: ${r.warnings.join(' | ')}` : ''
        }`,
      });
    } finally {
      setMigrating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 font-mono text-xs text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-accent" />
        Loading shared company settings…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            Shared Branding &amp; SEO
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ink">Company Settings</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={applyMerakiPreset}>
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Meraki Preset</span>
          </Button>
          <Button variant="primary" size="sm" disabled={saving} onClick={() => void handleSave()}>
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Publishing…' : 'Save & Publish'}</span>
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-sm border px-4 py-2.5 text-xs ${
            feedback.kind === 'error'
              ? 'border-status-sold/35 bg-status-sold-bg text-status-sold'
              : 'border-status-available/35 bg-status-available-bg text-status-available'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Safe non-destructive browser-to-Supabase migration utility */}
      <Surface variant="elevated" className="space-y-3 border-brand/25 bg-[#F4F7F4] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">
              <Database className="h-3.5 w-3.5" />
              Safe Legacy Local Data Migration
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Export a JSON backup of any earlier browser-local projects, IndexedDB map artwork,
              destinations, and custom route waypoints, then import missing items safely into
              Supabase without overwriting newer server records or deleting local data.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => void handleDownloadBackup()}>
            <Download className="h-3.5 w-3.5" />
            <span>Download Local Backup JSON</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={migrating}
            onClick={() => void handleMigrateToSharedDb()}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{migrating ? 'Migrating…' : 'Migrate Browser Data to Shared DB'}</span>
          </Button>
        </div>
      </Surface>

      <Surface variant="elevated" className="space-y-5 p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">Brand Identity</h2>
          <Badge tone="neutral">{company.brandPreset ?? 'meraki'}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cs-brand" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Brand Name
            </label>
            <input
              id="cs-brand"
              value={company.brandName}
              onChange={(e) => setCompany((c) => ({ ...c, brandName: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="cs-legal" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Legal Name
            </label>
            <input
              id="cs-legal"
              value={company.legalName}
              onChange={(e) => setCompany((c) => ({ ...c, legalName: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cs-tagline" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Tagline
          </label>
          <input
            id="cs-tagline"
            value={company.tagline}
            onChange={(e) => setCompany((c) => ({ ...c, tagline: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="cs-summary" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Company Summary
          </label>
          <textarea
            id="cs-summary"
            rows={2}
            value={company.summary}
            onChange={(e) => setCompany((c) => ({ ...c, summary: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Select Logo from Media</span>
          </Button>
          {company.logo?.url ? (
            <span className="font-mono text-[11px] text-ink-muted">Logo configured: {company.logo.alt}</span>
          ) : (
            <span className="font-mono text-[11px] text-ink-muted">Using vector Meraki logo</span>
          )}
        </div>
      </Surface>

      <Surface variant="elevated" className="space-y-4 p-6">
        <h2 className="border-b border-border pb-3 font-display text-2xl font-medium text-ink">
          Contact Details &amp; Social Links
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cs-phone" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Phone
            </label>
            <input
              id="cs-phone"
              value={company.contact.phone}
              onChange={(e) =>
                setCompany((c) => ({ ...c, contact: { ...c.contact, phone: e.target.value } }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="cs-email" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Email
            </label>
            <input
              id="cs-email"
              value={company.contact.email}
              onChange={(e) =>
                setCompany((c) => ({ ...c, contact: { ...c.contact, email: e.target.value } }))
              }
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cs-address" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Office Address
          </label>
          <input
            id="cs-address"
            value={company.contact.officeAddress}
            onChange={(e) =>
              setCompany((c) => ({ ...c, contact: { ...c.contact, officeAddress: e.target.value } }))
            }
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Social Links
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setCompany((c) => ({
                  ...c,
                  contact: {
                    ...c.contact,
                    socialLinks: [...c.contact.socialLinks, { label: 'Instagram', url: '' }],
                  },
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Link</span>
            </Button>
          </div>
          {company.contact.socialLinks.map((link, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[140px_1fr_auto]">
              <input
                aria-label="Social label"
                value={link.label}
                onChange={(e) =>
                  setCompany((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      socialLinks: c.contact.socialLinks.map((s, i) =>
                        i === idx ? { ...s, label: e.target.value } : s,
                      ),
                    },
                  }))
                }
                className="rounded-sm border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
              />
              <input
                aria-label="Social URL"
                value={link.url}
                placeholder="https://..."
                onChange={(e) =>
                  setCompany((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      socialLinks: c.contact.socialLinks.map((s, i) =>
                        i === idx ? { ...s, url: e.target.value } : s,
                      ),
                    },
                  }))
                }
                className="rounded-sm border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setCompany((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      socialLinks: c.contact.socialLinks.filter((_, i) => i !== idx),
                    },
                  }))
                }
              >
                <Trash2 className="h-3.5 w-3.5 text-status-sold" />
              </Button>
            </div>
          ))}
        </div>
      </Surface>

      <Surface variant="elevated" className="space-y-4 p-6">
        <h2 className="border-b border-border pb-3 font-display text-2xl font-medium text-ink">
          Default SEO
        </h2>
        <div>
          <label htmlFor="cs-seo-title" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            SEO Title
          </label>
          <input
            id="cs-seo-title"
            value={company.seo.title}
            onChange={(e) =>
              setCompany((c) => ({ ...c, seo: { ...c.seo, title: e.target.value } }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="cs-seo-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            SEO Description
          </label>
          <textarea
            id="cs-seo-desc"
            rows={2}
            value={company.seo.description}
            onChange={(e) =>
              setCompany((c) => ({ ...c, seo: { ...c.seo, description: e.target.value } }))
            }
            className={inputClass}
          />
        </div>
      </Surface>

      <LegalSettingsPanel company={company} onChange={setCompany} inputClass={inputClass} />

      <MediaPickerModal
        open={pickerOpen}
        filterKind="image"
        onClose={() => setPickerOpen(false)}
        onSelect={(item, url) => {
          if (!url) return;
          setCompany((c) => ({
            ...c,
            logo: { id: item.id, url, alt: item.alt, kind: item.kind === 'svg' ? 'svg' : 'image' },
          }));
        }}
      />
    </div>
  );
}
