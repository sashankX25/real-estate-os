import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  GlobeLock,
  Image as ImageIcon,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  Plus,
  Save,
  Settings2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ConnectivityStudioEditor } from '@/components/location';
import { MasterplanEditor } from '@/components/masterplan';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentMeta } from '@/hooks';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import {
  buildDefaultConnectivityDocForProject,
  formatBytes,
  slugifyProjectName,
} from '@/lib/cms';
import type {
  DocumentAccessMode,
  MediaAsset,
  ProjectAmenity,
  ProjectCategory,
  ProjectDocument,
  ProjectDocumentType,
  ProjectRecord,
  ProjectSpecification,
  ProjectStatus,
} from '@/types';
import { EnquiryPromptAndReraPanel } from '@/components/admin/EnquiryPromptAndReraPanel';
import { MediaPickerModal } from './AdminMediaLibraryPage';

type EditorTab =
  | 'general'
  | 'highlights'
  | 'media'
  | 'amenities'
  | 'connectivity'
  | 'masterplan'
  | 'documents'
  | 'sources';

const TABS: readonly { readonly id: EditorTab; readonly label: string; readonly icon: typeof Settings2 }[] = [
  { id: 'general', label: 'General & SEO', icon: Settings2 },
  { id: 'highlights', label: 'Highlights & Stats', icon: Sparkles },
  { id: 'media', label: 'Gallery & Carousel', icon: ImageIcon },
  { id: 'amenities', label: 'Amenities & Specs', icon: Layers },
  { id: 'connectivity', label: 'Connectivity Map', icon: MapPin },
  { id: 'masterplan', label: 'Masterplan', icon: MapIcon },
  { id: 'documents', label: 'Documents & Gating', icon: FileText },
  { id: 'sources', label: 'Brochure Sources', icon: BookOpen },
];

export function AdminProjectEditorPage() {
  const { projectId } = useParams<{ projectId: string }>();

  const [project, setProject] = useState<ProjectRecord | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [publishState, setPublishState] = useState<'idle' | 'saving' | 'publishing' | 'unpublishing' | 'failed'>('idle');
  const [driftDialog, setDriftDialog] = useState<{
    message: string;
    flaggedRoutes: readonly { readonly id: string; readonly name: string }[];
  } | null>(null);
  const [tab, setTab] = useState<EditorTab>('general');
  const [connectivityDirty, setConnectivityDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [pickerTarget, setPickerTarget] = useState<
    | null
    | { kind: 'hero' }
    | { kind: 'gallery-new' }
    | { kind: 'masterplan' }
    | { kind: 'masterplan-marker'; markerId: string }
    | { kind: 'doc-file'; docId: string }
  >(null);

  const loadProject = useCallback(async () => {
    if (!projectId) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await AdminCmsApi.getProject(projectId);
    if (!res.ok) {
      if (res.status === 404) setNotFound(true);
      else setFeedback({ kind: 'error', text: res.error });
      setLoading(false);
      return;
    }
    setProject(res.project);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  useDocumentMeta({
    title: project ? `Edit ${project.name} — Meraki Prop Solutions CMS` : 'Edit Project — CMS',
    description: 'Multi-section CMS editor for shared-database project microsite content, maps, masterplans, and documents.',
  });

  const connectivityDefaultDoc = useMemo(
    () => (project ? buildDefaultConnectivityDocForProject(project) : null),
    [project?.id], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 font-mono text-xs text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        Loading project from shared database…
      </div>
    );
  }

  if (notFound || !project) {
    return <Navigate to={ROUTES.admin.projects} replace />;
  }

  const slugIsUnique = Boolean(project.slug.trim());
  const isLive = project.published && project.status !== 'archived';

  const inputClass =
    'mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  const handleSaveDraft = async (override?: ProjectRecord): Promise<boolean> => {
    const target = override ?? project;
    setPublishState('saving');
    const res = await AdminCmsApi.saveProjectDraft(target.id, target);
    if (!res.ok) {
      setPublishState('failed');
      setFeedback({ kind: 'error', text: res.error });
      return false;
    }
    setProject(res.project);
    setPublishState('idle');
    setFeedback({
      kind: 'success',
      text: `Saved draft "${res.project.name}" to shared database. Public visitors keep seeing the previous published snapshot until you click "Publish Live".`,
    });
    return true;
  };

  const handlePublishLive = async (acknowledgeOriginDrift = false) => {
    if (connectivityDirty) {
      setTab('connectivity');
      setFeedback({
        kind: 'error',
        text: 'You have unsaved Connectivity Map edits. Click "Save Map Draft" inside the Connectivity Map tab before publishing live.',
      });
      return;
    }
    // Save latest project draft edits first so Publish Live atomically snapshots everything.
    const savedOk = await handleSaveDraft();
    if (!savedOk) return;
    setPublishState('publishing');
    const res = await AdminCmsApi.publishProject(project.id, { acknowledgeOriginDrift });
    if (!res.ok) {
      if (res.code === 'ORIGIN_REVIEW_REQUIRED') {
        setPublishState('idle');
        setDriftDialog({
          message: res.error,
          flaggedRoutes: res.flaggedRoutes ?? [],
        });
        return;
      }
      setPublishState('failed');
      setFeedback({ kind: 'error', text: `Publishing failed: ${res.error}` });
      return;
    }
    setProject(res.project);
    setDriftDialog(null);
    setPublishState('idle');
    setFeedback({
      kind: 'success',
      text: `Published "${res.project.name}" live (v${res.contentVersion}) at ${new Date(
        res.publishedAt,
      ).toLocaleString()}. Public visitors now see these updates.`,
    });
  };

  const handleUnpublish = async () => {
    setPublishState('unpublishing');
    const res = await AdminCmsApi.unpublishProject(project.id);
    if (!res.ok) {
      setPublishState('failed');
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setProject(res.project);
    setPublishState('idle');
    setFeedback({
      kind: 'success',
      text: `Unpublished "${res.project.name}". Removed from public website; draft records preserved safely.`,
    });
  };

  const handleEnableInteractiveMasterplan = () => {
    const previewImg = project.masterplanPreview?.image;
    const imgUrl = previewImg?.url ?? '';
    setProject((p) =>
      p
        ? {
            ...p,
            masterplanInteractive: {
              id: `mp-${p.id}`,
              projectId: p.id,
              title: `${p.name} Interactive Masterplan`,
              subtitle: 'Upload the project site layout and place markers.',
              imageUrl: imgUrl,
              imageAlt: previewImg?.alt || `${p.name} masterplan`,
              imageWidth: previewImg?.width || 1200,
              imageHeight: previewImg?.height || 800,
              isDemoData: p.isDemoData ?? false,
              markers: [],
            },
          }
        : p,
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            to={ROUTES.admin.projects}
            className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Projects
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
              {project.name}
            </h1>
            <Badge tone={isLive ? 'accent' : 'neutral'}>
              {publishState === 'publishing'
                ? 'Publishing…'
                : publishState === 'failed'
                  ? 'Publish Failed'
                  : project.status === 'archived'
                    ? 'Archived'
                    : isLive
                      ? 'Published'
                      : project.publicationStatus === 'unpublished'
                        ? 'Unpublished'
                        : 'Draft'}
            </Badge>
            {project.hasUnpublishedChanges ? (
              <Badge tone="neutral">Unpublished Draft Changes</Badge>
            ) : null}
          </div>
          <p className="mt-1 font-mono text-[11px] text-ink-muted">
            /projects/{project.slug}
            {project.publishedAt
              ? ` · Last published: ${new Date(project.publishedAt).toLocaleString()}`
              : ' · Not yet published live'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={ROUTES.admin.projectPreview(project.id)}
            onClick={() => {
              void handleSaveDraft();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium uppercase tracking-[0.08em] text-ink hover:bg-surface-muted"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Draft
          </Link>
          <Button
            variant="secondary"
            size="sm"
            disabled={publishState !== 'idle'}
            onClick={() => void handleSaveDraft()}
          >
            <Save className="h-3.5 w-3.5" />
            <span>{publishState === 'saving' ? 'Saving Draft…' : 'Save Draft'}</span>
          </Button>
          {isLive ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={publishState !== 'idle'}
              onClick={() => void handleUnpublish()}
            >
              <GlobeLock className="h-3.5 w-3.5" />
              <span>{publishState === 'unpublishing' ? 'Unpublishing…' : 'Unpublish'}</span>
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            disabled={publishState !== 'idle'}
            onClick={() => void handlePublishLive(false)}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{publishState === 'publishing' ? 'Publishing…' : 'Publish Live'}</span>
          </Button>
        </div>
      </div>

      {driftDialog ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/75 p-4 backdrop-blur-xs"
          onClick={() => setDriftDialog(null)}
        >
          <Surface variant="elevated" className="w-full max-w-md space-y-4 p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-2xl font-medium text-ink">
              Review route origins before publishing
            </h2>
            <p className="text-xs leading-relaxed text-ink-secondary">{driftDialog.message}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDriftDialog(null)}>
                Cancel
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDriftDialog(null);
                  setTab('connectivity');
                }}
              >
                Open Connectivity
              </Button>
              <Button variant="primary" size="sm" onClick={() => void handlePublishLive(true)}>
                Publish Anyway
              </Button>
            </div>
          </Surface>
        </div>
      ) : null}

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

      {/* Multi-section Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Project editor sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors ${
              tab === id
                ? 'border-brand bg-brand text-ink-inverse'
                : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
            {id === 'connectivity' && connectivityDirty ? (
              <span
                className="h-2 w-2 rounded-full bg-status-reserved"
                title="Unsaved Connectivity Map changes"
                aria-label="Unsaved changes"
              />
            ) : null}
          </button>
        ))}
      </div>

      {/* TAB 1: General & SEO */}
      {tab === 'general' ? (
        <div className="space-y-5">
        <Surface variant="elevated" className="space-y-5 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pe-name" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Project Name *
              </label>
              <input
                id="pe-name"
                value={project.name}
                onChange={(e) => setProject({ ...project, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="pe-slug" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                  URL Slug *
                </label>
                <button
                  type="button"
                  onClick={() => setProject({ ...project, slug: slugifyProjectName(project.name) })}
                  className="cursor-pointer font-mono text-[9.5px] uppercase text-accent hover:underline"
                >
                  Auto-slug
                </button>
              </div>
              <input
                id="pe-slug"
                value={project.slug}
                onChange={(e) => setProject({ ...project, slug: slugifyProjectName(e.target.value) })}
                className={`${inputClass} font-mono text-xs ${!slugIsUnique ? 'border-status-sold' : ''}`}
              />
              {!slugIsUnique ? (
                <p className="mt-1 text-[11px] text-status-sold">
                  Slug already exists or is empty — choose a unique URL slug.
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pe-subtitle" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Subtitle / Headline
              </label>
              <input
                id="pe-subtitle"
                value={project.subtitle}
                onChange={(e) => setProject({ ...project, subtitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pe-developer" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Developer Name
              </label>
              <input
                id="pe-developer"
                value={project.developerName ?? ''}
                placeholder="e.g. Ishtika Homes / Vibranium"
                onChange={(e) => setProject({ ...project, developerName: e.target.value || undefined })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pe-summary" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
              Project Summary
            </label>
            <textarea
              id="pe-summary"
              rows={3}
              value={project.summary}
              onChange={(e) => setProject({ ...project, summary: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pe-cat" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Category
              </label>
              <select
                id="pe-cat"
                value={project.category}
                onChange={(e) => setProject({ ...project, category: e.target.value as ProjectCategory })}
                className={inputClass}
              >
                <option value="plotted-development">Plotted Development</option>
                <option value="villas">Villas</option>
                <option value="apartments">Apartments</option>
                <option value="commercial">Commercial</option>
                <option value="mixed-use">Mixed Use</option>
              </select>
            </div>
            <div>
              <label htmlFor="pe-status" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Project Status
              </label>
              <select
                id="pe-status"
                value={project.status}
                onChange={(e) => setProject({ ...project, status: e.target.value as ProjectStatus })}
                className={inputClass}
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="ready">Ready</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label htmlFor="pe-loc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Location Label
              </label>
              <input
                id="pe-loc"
                value={project.locationLabel}
                onChange={(e) => setProject({ ...project, locationLabel: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="pe-price" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Starting Price
              </label>
              <input
                id="pe-price"
                value={project.startingPriceDisplay ?? ''}
                onChange={(e) => setProject({ ...project, startingPriceDisplay: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pe-area" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Total Area
              </label>
              <input
                id="pe-area"
                value={project.totalAreaDisplay ?? ''}
                onChange={(e) => setProject({ ...project, totalAreaDisplay: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pe-cta1" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Primary CTA Label
              </label>
              <input
                id="pe-cta1"
                value={project.heroCtaLabel ?? 'Enquire Now'}
                onChange={(e) => setProject({ ...project, heroCtaLabel: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pe-cta2" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                Secondary CTA
              </label>
              <input
                id="pe-cta2"
                value={project.secondaryCtaLabel ?? 'Explore Masterplan'}
                onChange={(e) => setProject({ ...project, secondaryCtaLabel: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div>
              <label htmlFor="pe-seo-title" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                SEO Title
              </label>
              <input
                id="pe-seo-title"
                value={project.seo.title}
                onChange={(e) => setProject({ ...project, seo: { ...project.seo, title: e.target.value } })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pe-seo-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                SEO Description
              </label>
              <input
                id="pe-seo-desc"
                value={project.seo.description}
                onChange={(e) =>
                  setProject({ ...project, seo: { ...project.seo, description: e.target.value } })
                }
                className={inputClass}
              />
            </div>
          </div>
        </Surface>

        <EnquiryPromptAndReraPanel
          project={project}
          onChange={(next) => setProject(next)}
          inputClass={inputClass}
        />
        </div>
      ) : null}

      {/* TAB 2: Highlights & Stats */}
      {tab === 'highlights' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Surface variant="elevated" className="space-y-3 p-5">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h2 className="font-display text-2xl font-medium text-ink">Key Highlights</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setProject({
                    ...project,
                    highlights: [
                      ...project.highlights,
                      { id: `hl-${Date.now().toString(36)}`, label: 'New Metric', value: '—' },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </div>
            {project.highlights.map((hl, idx) => (
              <div key={hl.id} className="grid grid-cols-[1fr_120px_auto] gap-2">
                <input
                  value={hl.label}
                  aria-label="Highlight label"
                  onChange={(e) =>
                    setProject({
                      ...project,
                      highlights: project.highlights.map((h, i) =>
                        i === idx ? { ...h, label: e.target.value } : h,
                      ),
                    })
                  }
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  value={hl.value}
                  aria-label="Highlight value"
                  onChange={(e) =>
                    setProject({
                      ...project,
                      highlights: project.highlights.map((h, i) =>
                        i === idx ? { ...h, value: e.target.value } : h,
                      ),
                    })
                  }
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setProject({
                      ...project,
                      highlights: project.highlights.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5 text-status-sold" />
                </Button>
              </div>
            ))}
          </Surface>

          <Surface variant="elevated" className="space-y-3 p-5">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h2 className="font-display text-2xl font-medium text-ink">Animated Statistics</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setProject({
                    ...project,
                    stats: [
                      ...(project.stats ?? []),
                      {
                        id: `st-${Date.now().toString(36)}`,
                        target: 100,
                        suffix: '+',
                        label: 'New Statistic',
                      },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </div>
            {(project.stats ?? []).map((st, idx) => (
              <div key={st.id} className="grid grid-cols-[1fr_72px_58px_auto] gap-2">
                <input
                  value={st.label}
                  aria-label="Stat label"
                  onChange={(e) =>
                    setProject({
                      ...project,
                      stats: (project.stats ?? []).map((s, i) =>
                        i === idx ? { ...s, label: e.target.value } : s,
                      ),
                    })
                  }
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={st.target}
                  aria-label="Stat target"
                  onChange={(e) =>
                    setProject({
                      ...project,
                      stats: (project.stats ?? []).map((s, i) =>
                        i === idx ? { ...s, target: Number(e.target.value) || 0 } : s,
                      ),
                    })
                  }
                  className="rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs"
                />
                <input
                  value={st.suffix}
                  aria-label="Stat suffix"
                  onChange={(e) =>
                    setProject({
                      ...project,
                      stats: (project.stats ?? []).map((s, i) =>
                        i === idx ? { ...s, suffix: e.target.value } : s,
                      ),
                    })
                  }
                  className="rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setProject({
                      ...project,
                      stats: (project.stats ?? []).filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5 text-status-sold" />
                </Button>
              </div>
            ))}
          </Surface>
        </div>
      ) : null}

      {/* TAB 3: Gallery & Carousel */}
      {tab === 'media' ? (
        <Surface variant="elevated" className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="font-display text-2xl font-medium text-ink">Hero &amp; Gallery Slides</h2>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPickerTarget({ kind: 'hero' })}>
                Pick Hero Image
              </Button>
              <Button variant="primary" size="sm" onClick={() => setPickerTarget({ kind: 'gallery-new' })}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Slide</span>
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-sm border border-border-strong bg-surface p-4 sm:flex-row sm:items-center">
            <div className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xs border border-border bg-surface-muted sm:w-56">
              {project.heroMedia?.url ? (
                <img
                  src={project.heroMedia.url}
                  alt={project.heroMedia.alt || `${project.name} hero`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted">
                  No hero image set
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                Primary Hero Image
              </p>
              <p className="truncate text-sm font-medium text-ink">
                {project.heroMedia?.alt || 'Select an image from the shared Media Library'}
              </p>
              {project.heroMedia?.width && project.heroMedia?.height ? (
                <p className="font-mono text-[10px] text-ink-muted">
                  {project.heroMedia.width} × {project.heroMedia.height} px
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {project.gallery.map((slide, idx) => (
              <div key={slide.id} className="overflow-hidden rounded-sm border border-border-strong bg-surface">
                <img src={slide.url} alt={slide.alt} className="aspect-[16/10] w-full object-cover" />
                <div className="space-y-2 p-3">
                  <input
                    value={slide.caption ?? ''}
                    placeholder="Caption..."
                    onChange={(e) =>
                      setProject({
                        ...project,
                        gallery: project.gallery.map((g, i) =>
                          i === idx ? { ...g, caption: e.target.value } : g,
                        ),
                      })
                    }
                    className="block w-full rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-center text-status-sold hover:bg-status-sold-bg"
                    onClick={() =>
                      setProject({
                        ...project,
                        gallery: project.gallery.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Surface>
      ) : null}

      {/* TAB 4: Amenities, Environment & Specifications */}
      {tab === 'amenities' ? (
        <div className="space-y-6">
          {(
            [
              {
                key: 'amenities' as const,
                title: 'Amenities Slides (Energetic Living Frames)',
                slides: project.amenities,
                copy: project.amenitiesSection,
                defaultEyebrow: 'Amenities & Shared Spaces',
                defaultHeadline: 'Composed for unhurried daily rituals.',
                onUpdateCopy: (patch: Partial<NonNullable<ProjectRecord['amenitiesSection']>>) =>
                  setProject({
                    ...project,
                    amenitiesSection: { ...project.amenitiesSection, ...patch },
                  }),
                onUpdateSlides: (next: ProjectAmenity[]) =>
                  setProject({
                    ...project,
                    amenities: next.map((item, i) => ({ ...item, order: i })),
                  }),
              },
              {
                key: 'environment' as const,
                title: 'Environment Slides (Calm Living Frames)',
                slides: project.environmentSection?.slides ?? [],
                copy: project.environmentSection,
                defaultEyebrow: 'Environment & Landscape',
                defaultHeadline: 'Rooted in quiet canopy and living ground.',
                onUpdateCopy: (patch: Partial<NonNullable<ProjectRecord['amenitiesSection']>>) =>
                  setProject({
                    ...project,
                    environmentSection: {
                      slides: project.environmentSection?.slides ?? [],
                      ...project.environmentSection,
                      ...patch,
                    },
                  }),
                onUpdateSlides: (next: ProjectAmenity[]) =>
                  setProject({
                    ...project,
                    environmentSection: {
                      ...project.environmentSection,
                      slides: next.map((item, i) => ({ ...item, order: i })),
                    },
                  }),
              },
            ] as const
          ).map((group) => (
            <Surface key={group.key} variant="elevated" className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="font-display text-2xl font-medium text-ink">{group.title}</h2>
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                    Reorder, assign gallery images, set focal positions, and edit captions.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const fallbackMedia: MediaAsset | undefined = project.gallery[0];
                    group.onUpdateSlides([
                      ...group.slides,
                      {
                        id: `${group.key === 'amenities' ? 'am' : 'env'}-${Date.now().toString(36)}`,
                        name: group.key === 'amenities' ? 'New Amenity' : 'New Landscape Space',
                        category: group.key === 'amenities' ? 'Clubhouse' : 'Landscape',
                        description: '',
                        focalPoint: '50% 50%',
                        order: group.slides.length,
                        media: fallbackMedia,
                      },
                    ]);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Slide</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={group.copy?.eyebrow ?? ''}
                  placeholder={`Eyebrow (${group.defaultEyebrow})`}
                  onChange={(e) => group.onUpdateCopy({ eyebrow: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  value={group.copy?.headline ?? ''}
                  placeholder={`Headline (${group.defaultHeadline})`}
                  onChange={(e) => group.onUpdateCopy({ headline: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  value={group.copy?.subtitle ?? ''}
                  placeholder="Subtitle (optional italic line)"
                  onChange={(e) => group.onUpdateCopy({ subtitle: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  value={group.copy?.ctaLabel ?? ''}
                  placeholder="CTA label (e.g. Book a Site Visit)"
                  onChange={(e) => group.onUpdateCopy({ ctaLabel: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
                />
                <input
                  value={group.copy?.ctaHref ?? ''}
                  placeholder="CTA anchor or URL (e.g. #enquire)"
                  onChange={(e) => group.onUpdateCopy({ ctaHref: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <textarea
                  rows={2}
                  value={group.copy?.description ?? ''}
                  placeholder="Editorial section description shown in the fixed left column..."
                  onChange={(e) => group.onUpdateCopy({ description: e.target.value })}
                  className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs sm:col-span-2"
                />
              </div>

              <div className="space-y-3">
                {group.slides.map((am, idx) => (
                  <div
                    key={am.id}
                    className="grid grid-cols-1 gap-3 rounded-sm border border-border bg-surface p-3 md:grid-cols-[88px_1fr_auto]"
                  >
                    <div className="h-20 w-full overflow-hidden rounded-xs border border-border bg-surface-muted md:h-20 md:w-[88px]">
                      {am.media?.url ? (
                        <img
                          src={am.media.url}
                          alt={am.media.alt || am.name}
                          style={{ objectPosition: am.focalPoint || '50% 50%' }}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-mono text-[9px] text-ink-muted">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px_130px]">
                        <input
                          value={am.name}
                          placeholder="Slide title"
                          onChange={(e) =>
                            group.onUpdateSlides(
                              group.slides.map((a, i) =>
                                i === idx ? { ...a, name: e.target.value } : a,
                              ),
                            )
                          }
                          className="rounded-sm border border-border-strong bg-canvas px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={am.category}
                          placeholder="Category"
                          onChange={(e) =>
                            group.onUpdateSlides(
                              group.slides.map((a, i) =>
                                i === idx ? { ...a, category: e.target.value } : a,
                              ),
                            )
                          }
                          className="rounded-sm border border-border-strong bg-canvas px-2.5 py-1.5 text-xs"
                        />
                        <select
                          aria-label="Image focal position"
                          value={am.focalPoint || '50% 50%'}
                          onChange={(e) =>
                            group.onUpdateSlides(
                              group.slides.map((a, i) =>
                                i === idx ? { ...a, focalPoint: e.target.value } : a,
                              ),
                            )
                          }
                          className="rounded-sm border border-border-strong bg-canvas px-2 py-1.5 text-xs"
                        >
                          {am.focalPoint &&
                          ![
                            '50% 50%',
                            '50% 25%',
                            '50% 42%',
                            '50% 60%',
                            '50% 78%',
                            '25% 50%',
                            '75% 50%',
                          ].includes(am.focalPoint) ? (
                            <option value={am.focalPoint}>Focal: {am.focalPoint}</option>
                          ) : null}
                          <option value="50% 50%">Focal: Center</option>
                          <option value="50% 25%">Focal: Top</option>
                          <option value="50% 42%">Focal: Upper</option>
                          <option value="50% 60%">Focal: Lower</option>
                          <option value="50% 78%">Focal: Bottom</option>
                          <option value="25% 50%">Focal: Left</option>
                          <option value="75% 50%">Focal: Right</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          value={am.description ?? ''}
                          placeholder="Short caption / description"
                          onChange={(e) =>
                            group.onUpdateSlides(
                              group.slides.map((a, i) =>
                                i === idx ? { ...a, description: e.target.value } : a,
                              ),
                            )
                          }
                          className="rounded-sm border border-border-strong bg-canvas px-2.5 py-1.5 text-xs"
                        />
                        <select
                          aria-label="Pick slide image from gallery"
                          value={project.gallery.find((g) => g.url === am.media?.url)?.id ?? ''}
                          onChange={(e) => {
                            const picked = project.gallery.find((g) => g.id === e.target.value);
                            if (!picked) return;
                            group.onUpdateSlides(
                              group.slides.map((a, i) => (i === idx ? { ...a, media: picked } : a)),
                            );
                          }}
                          className="rounded-sm border border-border-strong bg-canvas px-2 py-1.5 text-xs"
                        >
                          <option value="">Image from project gallery…</option>
                          {project.gallery.map((g, gi) => (
                            <option key={g.id} value={g.id}>
                              {gi + 1}. {g.caption || g.alt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 md:flex-col">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === 0}
                        aria-label="Move slide up"
                        onClick={() => {
                          if (idx === 0) return;
                          const copy = [...group.slides];
                          [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                          group.onUpdateSlides(copy);
                        }}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === group.slides.length - 1}
                        aria-label="Move slide down"
                        onClick={() => {
                          if (idx >= group.slides.length - 1) return;
                          const copy = [...group.slides];
                          [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                          group.onUpdateSlides(copy);
                        }}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Remove slide"
                        onClick={() =>
                          group.onUpdateSlides(group.slides.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-status-sold" />
                      </Button>
                    </div>
                  </div>
                ))}
                {group.slides.length === 0 ? (
                  <p className="rounded-sm border border-dashed border-border-strong p-4 text-center font-mono text-xs text-ink-muted">
                    No slides yet — click &ldquo;Add Slide&rdquo; to build this section.
                  </p>
                ) : null}
              </div>
            </Surface>
          ))}

          <Surface variant="elevated" className="space-y-3 p-5">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h2 className="font-display text-2xl font-medium text-ink">Specifications</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setProject({
                    ...project,
                    specifications: [
                      ...project.specifications,
                      {
                        id: `sp-${Date.now().toString(36)}`,
                        layer: 'surface',
                        title: 'New Spec',
                        summary: 'Describe specification details.',
                      },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </div>
            {project.specifications.map((sp, idx) => (
              <div key={sp.id} className="space-y-1.5 rounded-sm border border-border bg-surface p-2.5">
                <div className="grid grid-cols-[1fr_115px_auto] gap-2">
                  <input
                    value={sp.title}
                    onChange={(e) =>
                      setProject({
                        ...project,
                        specifications: project.specifications.map((s, i) =>
                          i === idx ? { ...s, title: e.target.value } : s,
                        ),
                      })
                    }
                    className="rounded-sm border border-border-strong bg-surface px-2 py-1 text-xs font-medium"
                  />
                  <select
                    value={sp.layer}
                    onChange={(e) =>
                      setProject({
                        ...project,
                        specifications: project.specifications.map((s, i) =>
                          i === idx ? { ...s, layer: e.target.value as ProjectSpecification['layer'] } : s,
                        ),
                      })
                    }
                    className="rounded-sm border border-border-strong bg-surface px-1.5 py-1 text-xs"
                  >
                    <option value="surface">surface</option>
                    <option value="underground">underground</option>
                    <option value="structural">structural</option>
                    <option value="utilities">utilities</option>
                  </select>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setProject({
                        ...project,
                        specifications: project.specifications.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-status-sold" />
                  </Button>
                </div>
                <input
                  value={sp.summary}
                  onChange={(e) =>
                    setProject({
                      ...project,
                      specifications: project.specifications.map((s, i) =>
                        i === idx ? { ...s, summary: e.target.value } : s,
                      ),
                    })
                  }
                  className="block w-full rounded-sm border border-border bg-surface-muted/40 px-2 py-1 text-xs"
                />
              </div>
            ))}
          </Surface>
        </div>
      ) : null}

      {/* TAB 5: Integrated Connectivity Map Studio (Reused, Project-Scoped, Shared DB) */}
      {tab === 'connectivity' && connectivityDefaultDoc ? (
        <div className="space-y-3">
          <p className="font-mono text-[11px] text-ink-muted">
            Editing shared connectivity document for <strong>{project.name}</strong> ({project.id}).
            Map artwork uploads to Supabase Storage; &ldquo;Save Map Draft&rdquo; stays private
            until you click &ldquo;Publish Live&rdquo; above.
          </p>
          <ConnectivityStudioEditor
            key={project.id}
            defaultDocument={connectivityDefaultDoc}
            persistenceMode="server"
            onDirtyChange={setConnectivityDirty}
            onSaved={() => {
              setConnectivityDirty(false);
              setProject((p) => (p && p.published ? { ...p, hasUnpublishedChanges: true } : p));
            }}
          />
        </div>
      ) : null}

      {/* TAB 6: Integrated Masterplan Editor (Reused) */}
      {tab === 'masterplan' ? (
        <div className="space-y-4">
          {project.masterplanInteractive ? (
            <MasterplanEditor
              key={project.id}
              initialConfig={project.masterplanInteractive}
              persistenceMode="server"
              onPickExistingMedia={() => setPickerTarget({ kind: 'masterplan' })}
              onPickMarkerMedia={(markerId) =>
                setPickerTarget({ kind: 'masterplan-marker', markerId })
              }
              onConfigChange={(nextConfig) =>
                setProject((p) => (p ? { ...p, masterplanInteractive: nextConfig } : p))
              }
            />
          ) : (
            <Surface variant="elevated" className="py-12 text-center">
              <p className="font-display text-2xl font-medium text-ink">
                No interactive masterplan enabled yet
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-ink-secondary">
                Enable the interactive masterplan editor to upload the site layout artwork and
                place, edit, and save markers for this project.
              </p>
              <Button variant="primary" size="sm" className="mt-4" onClick={handleEnableInteractiveMasterplan}>
                <Plus className="h-3.5 w-3.5" />
                <span>Enable Interactive Masterplan</span>
              </Button>
            </Surface>
          )}
        </div>
      ) : null}

      {/* TAB 7: Documents & Lead-Gating */}
      {tab === 'documents' ? (
        <Surface variant="elevated" className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 className="font-display text-2xl font-medium text-ink">
                Documents &amp; Download Gating
              </h2>
              <p className="text-xs text-ink-secondary">
                Configure free, enquiry-gated, or simulated OTP downloads per document.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const doc: ProjectDocument = {
                  id: `doc-${Date.now().toString(36)}`,
                  projectId: project.id,
                  title: 'New Project Document',
                  type: 'brochure',
                  accessMode: 'enquiry',
                  sortOrder: (project.documents?.length ?? 0) + 1,
                  updatedAt: new Date().toISOString(),
                };
                setProject({ ...project, documents: [...(project.documents ?? []), doc] });
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Document</span>
            </Button>
          </div>

          <div className="space-y-3">
            {(project.documents ?? []).map((doc, idx) => (
              <div key={doc.id} className="space-y-3 rounded-sm border border-border-strong bg-surface p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px_185px_auto]">
                  <input
                    value={doc.title}
                    aria-label="Document title"
                    onChange={(e) =>
                      setProject({
                        ...project,
                        documents: (project.documents ?? []).map((d, i) =>
                          i === idx ? { ...d, title: e.target.value } : d,
                        ),
                      })
                    }
                    className="rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink"
                  />
                  <select
                    value={doc.type}
                    aria-label="Document type"
                    onChange={(e) =>
                      setProject({
                        ...project,
                        documents: (project.documents ?? []).map((d, i) =>
                          i === idx ? { ...d, type: e.target.value as ProjectDocumentType } : d,
                        ),
                      })
                    }
                    className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-ink"
                  >
                    <option value="brochure">Brochure</option>
                    <option value="floor-plan">Floor Plan</option>
                    <option value="price-list">Price List</option>
                    <option value="masterplan">Masterplan</option>
                    <option value="legal">Legal / Compliance</option>
                    <option value="other">Other</option>
                  </select>
                  <select
                    value={doc.accessMode}
                    aria-label="Document access mode"
                    onChange={(e) => {
                      const nextMode = e.target.value as DocumentAccessMode;
                      setProject({
                        ...project,
                        documents: (project.documents ?? []).map((d, i) =>
                          i === idx
                            ? {
                                ...d,
                                accessMode: nextMode,
                                isPrivate: nextMode !== 'free',
                                publicUrl: nextMode === 'free' ? d.publicUrl : undefined,
                              }
                            : d,
                        ),
                      });
                    }}
                    className="rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-ink"
                  >
                    <option value="free">Free Download</option>
                    <option value="enquiry">Enquiry Required</option>
                    <option value="otp">Phone Verification (Demo OTP)</option>
                  </select>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setProject({
                        ...project,
                        documents: (project.documents ?? []).filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-status-sold" />
                  </Button>
                </div>

                <input
                  value={doc.description ?? ''}
                  aria-label="Document description"
                  placeholder="Optional description shown in the public Documents section..."
                  onChange={(e) =>
                    setProject({
                      ...project,
                      documents: (project.documents ?? []).map((d, i) =>
                        i === idx ? { ...d, description: e.target.value } : d,
                      ),
                    })
                  }
                  className="block w-full rounded-sm border border-border bg-canvas px-3 py-1.5 text-xs text-ink"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        !doc.storagePath
                          ? 'neutral'
                          : doc.accessMode === 'free' && !doc.isPrivate
                            ? 'available'
                            : 'accent'
                      }
                    >
                      {!doc.storagePath
                        ? 'Unattached Demo Placeholder'
                        : doc.accessMode === 'free' && !doc.isPrivate
                          ? 'Public Storage'
                          : 'Private Bucket'}
                    </Badge>
                    <span className="font-mono text-[10.5px]">
                      {doc.fileName ? `File: ${doc.fileName}` : 'No binary attached (demo receipt)'}
                      {doc.fileSizeBytes ? ` · ${formatBytes(doc.fileSizeBytes)}` : ''}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPickerTarget({ kind: 'doc-file', docId: doc.id })}
                  >
                    Attach PDF from Media Library
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Surface>
      ) : null}

      {/* TAB 8: Admin-only Brochure Source References */}
      {tab === 'sources' ? (
        <Surface variant="elevated" className="space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-medium text-ink">
                  Brochure Source References
                </h2>
                <Badge tone="neutral">Admin Only · Hidden Publicly</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                Internal page-by-page traceability from the source brochure, including items flagged
                for manual review, conflicts, or missing details. Stripped automatically from public
                API responses.
              </p>
            </div>
            <Badge tone="accent">{project.sourceReferences?.length ?? 0} References</Badge>
          </div>

          {!project.sourceReferences || project.sourceReferences.length === 0 ? (
            <p className="rounded-sm border border-dashed border-border-strong p-6 text-center font-mono text-xs text-ink-muted">
              No brochure source references recorded for this project.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-sm border border-border-strong">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead className="bg-surface-muted font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                  <tr>
                    <th className="border-b border-border px-3 py-2.5">Field / Section</th>
                    <th className="border-b border-border px-3 py-2.5">Page</th>
                    <th className="border-b border-border px-3 py-2.5">Status</th>
                    <th className="border-b border-border px-3 py-2.5">Source Excerpt / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {project.sourceReferences.map((ref) => (
                    <tr key={ref.id} className="align-top">
                      <td className="px-3 py-2.5 font-medium text-ink">{ref.field}</td>
                      <td className="px-3 py-2.5 font-mono text-ink-secondary">
                        p. {ref.pageNumber}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge
                          tone={
                            ref.status === 'verified'
                              ? 'available'
                              : ref.status === 'conflict'
                                ? 'sold'
                                : ref.status === 'review'
                                  ? 'reserved'
                                  : 'neutral'
                          }
                        >
                          {ref.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-ink-secondary">
                        <p className="leading-relaxed">{ref.excerpt}</p>
                        {ref.note ? (
                          <p className="mt-1 font-mono text-[10.5px] text-ink-muted">
                            Note: {ref.note}
                          </p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      ) : null}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        filterKind={pickerTarget?.kind === 'doc-file' ? 'document' : 'image'}
        defaultFolder={
          pickerTarget?.kind === 'masterplan' || pickerTarget?.kind === 'masterplan-marker'
            ? 'masterplans'
            : undefined
        }
        acceptRasterOnly={
          pickerTarget?.kind === 'masterplan' || pickerTarget?.kind === 'masterplan-marker'
        }
        onClose={() => setPickerTarget(null)}
        onSelect={(item, url) => {
          if (!pickerTarget) return;
          if (pickerTarget.kind === 'hero' && url) {
            setProject({
              ...project,
              heroMedia: {
                id: item.id,
                url,
                alt: item.alt,
                width: item.width,
                height: item.height,
                kind: item.kind === 'svg' ? 'svg' : 'image',
              },
            });
          } else if (pickerTarget.kind === 'gallery-new' && url) {
            setProject({
              ...project,
              gallery: [
                ...project.gallery,
                {
                  id: item.id,
                  url,
                  alt: item.alt,
                  caption: item.alt,
                  width: item.width,
                  height: item.height,
                  kind: item.kind === 'svg' ? 'svg' : 'image',
                },
              ],
            });
          } else if (pickerTarget.kind === 'masterplan' && url) {
            setProject((p) =>
              p?.masterplanInteractive
                ? {
                    ...p,
                    masterplanInteractive: {
                      ...p.masterplanInteractive,
                      imageUrl: url,
                      imageAlt: item.alt || `${p.name} masterplan`,
                      imageWidth: item.width || p.masterplanInteractive.imageWidth || 1200,
                      imageHeight: item.height || p.masterplanInteractive.imageHeight || 800,
                      imageMediaId: item.id,
                      imageFileName: item.name,
                    },
                  }
                : p,
            );
            setFeedback({
              kind: 'success',
              text: `Selected "${item.name}" as masterplan artwork. Existing ${
                project.masterplanInteractive?.markers.length ?? 0
              } marker(s) preserved. Click "Save Draft" to persist.`,
            });
          } else if (pickerTarget.kind === 'masterplan-marker' && url) {
            setProject((p) =>
              p?.masterplanInteractive
                ? {
                    ...p,
                    masterplanInteractive: {
                      ...p.masterplanInteractive,
                      markers: p.masterplanInteractive.markers.map((m) =>
                        m.id === pickerTarget.markerId
                          ? {
                              ...m,
                              imageUrl: url,
                              imageAlt: item.alt || m.title,
                              imageMediaId: item.id,
                              imageFileName: item.name,
                            }
                          : m,
                      ),
                    },
                  }
                : p,
            );
            setFeedback({
              kind: 'success',
              text: `Attached "${item.name}" to the selected masterplan marker. Click "Save Draft" to persist.`,
            });
          } else if (pickerTarget.kind === 'doc-file') {
            setProject({
              ...project,
              documents: (project.documents ?? []).map((d) =>
                d.id === pickerTarget.docId
                  ? {
                      ...d,
                      mediaId: item.id,
                      fileName: item.name,
                      mimeType: item.mimeType,
                      fileSizeBytes: item.sizeBytes,
                      storageBucket: item.storageBucket,
                      storagePath: item.storagePath,
                      isPrivate: d.accessMode !== 'free' ? true : Boolean(item.isPrivate),
                      publicUrl: d.accessMode === 'free' ? item.publicUrl : undefined,
                      updatedAt: new Date().toISOString(),
                    }
                  : d,
              ),
            });
          }
        }}
      />
    </div>
  );
}
