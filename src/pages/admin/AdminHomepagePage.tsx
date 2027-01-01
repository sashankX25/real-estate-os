import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FeaturedProjectPopup } from '@/components/sections/FeaturedProjectPopup';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Surface } from '@/components/ui/Surface';
import { ROUTES } from '@/config/routes';
import { DEFAULT_HOMEPAGE_CONFIG, mergeHomepageConfig } from '@/data/homepageDefaults';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import type {
  HomepageConfig,
  HomepageSectionConfig,
  PopupFrequency,
  ProjectRecord,
} from '@/types';

type TabKey = 'hero' | 'sections' | 'featured' | 'contact' | 'popup';

const TABS: readonly { readonly id: TabKey; readonly label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'sections', label: 'Sections' },
  { id: 'featured', label: 'Featured Projects' },
  { id: 'contact', label: 'Contact & Footer' },
  { id: 'popup', label: 'Featured Popup' },
];

const FOCAL_OPTIONS = [
  { value: '50% 50%', label: 'Center' },
  { value: '50% 20%', label: 'Top' },
  { value: '50% 80%', label: 'Bottom' },
  { value: '20% 50%', label: 'Left' },
  { value: '80% 50%', label: 'Right' },
];

export function AdminHomepagePage() {
  const [tab, setTab] = useState<TabKey>('hero');
  const [config, setConfig] = useState<HomepageConfig>(DEFAULT_HOMEPAGE_CONFIG);
  const [hasUnpublished, setHasUnpublished] = useState(false);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [hasPublishedOnce, setHasPublishedOnce] = useState(false);
  const [publishedProjects, setPublishedProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<'draft' | 'publish' | 'revert' | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPopupPreview, setShowPopupPreview] = useState(false);
  const [pickProjectId, setPickProjectId] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadTargetRef = useRef<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    const [hpRes, projRes] = await Promise.all([
      AdminCmsApi.getHomepage(),
      AdminCmsApi.listProjects(),
    ]);
    if (!hpRes.ok) {
      setErrorMessage(hpRes.error);
    } else {
      setConfig(mergeHomepageConfig(hpRes.draft ?? hpRes.published ?? DEFAULT_HOMEPAGE_CONFIG));
      setHasUnpublished(hpRes.hasUnpublishedChanges);
      setPublishedAt(hpRes.publishedAt);
      setHasPublishedOnce(Boolean(hpRes.published));
    }
    if (projRes.ok) {
      setPublishedProjects(
        projRes.projects.filter((p) => p.published && p.status !== 'archived'),
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const markDirty = () => {
    setHasUnpublished(true);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleSaveDraft = async () => {
    setSaving('draft');
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await AdminCmsApi.saveHomepageDraft(config);
    setSaving(null);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setHasUnpublished(res.hasUnpublishedChanges);
    setStatusMessage('Homepage draft saved privately. Live visitors still see the last published version.');
  };

  const handlePublish = async () => {
    if (config.featuredPopup.enabled && !config.featuredPopup.projectId) {
      setTab('popup');
      setErrorMessage('Select a published project before publishing with the Featured Project Popup enabled.');
      return;
    }
    setSaving('publish');
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await AdminCmsApi.publishHomepage(config);
    setSaving(null);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setHasUnpublished(false);
    setHasPublishedOnce(true);
    setPublishedAt(res.publishedAt);
    setStatusMessage('Homepage published live successfully.');
  };

  const handleRevert = async () => {
    if (!window.confirm('Discard unpublished draft changes and revert to the last published homepage?')) {
      return;
    }
    setSaving('revert');
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await AdminCmsApi.revertHomepage();
    setSaving(null);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setConfig(mergeHomepageConfig(res.published ?? DEFAULT_HOMEPAGE_CONFIG));
    setHasUnpublished(false);
    setStatusMessage('Reverted to last published homepage version.');
  };

  const triggerUpload = (targetKey: string) => {
    pendingUploadTargetRef.current = targetKey;
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const target = pendingUploadTargetRef.current;
    pendingUploadTargetRef.current = null;
    if (!file || !target) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMessage('Please upload a PNG, JPG, or WebP image.');
      return;
    }

    setUploadingKey(target);
    setErrorMessage(null);
    const res = await AdminCmsApi.uploadMediaFile(file, {
      name: file.name,
      mimeType: file.type,
      folder: 'general',
      alt: file.name.replace(/\.[^.]+$/, ''),
      isPrivate: false,
    });
    setUploadingKey(null);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    const url = res.item.publicUrl;
    if (!url) {
      setErrorMessage('Upload completed without a public image URL.');
      return;
    }

    markDirty();
    if (target === 'hero') {
      setConfig((prev) => ({
        ...prev,
        hero: { ...prev.hero, image: { ...prev.hero.image, url } },
      }));
    } else if (target === 'popup') {
      setConfig((prev) => ({
        ...prev,
        featuredPopup: { ...prev.featuredPopup, imageUrl: url },
      }));
    } else if (target.startsWith('section:')) {
      const secId = target.slice('section:'.length);
      setConfig((prev) => ({
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === secId
            ? {
                ...s,
                image: {
                  url,
                  alt: s.image?.alt || s.label,
                  width: s.image?.width || 1200,
                  height: s.image?.height || 900,
                },
              }
            : s,
        ),
      }));
    }
    setStatusMessage('Image uploaded. Click Save Draft or Publish Homepage to apply.');
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= config.sections.length) return;
    markDirty();
    setConfig((prev) => {
      const next = [...prev.sections];
      const [item] = next.splice(index, 1);
      next.splice(nextIdx, 0, item);
      return { ...prev, sections: next };
    });
  };

  const updateSection = (id: HomepageSectionConfig['id'], patch: Partial<HomepageSectionConfig>) => {
    markDirty();
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addFeaturedProject = () => {
    if (!pickProjectId) return;
    if (config.featuredProjects.items.some((i) => i.projectId === pickProjectId)) return;
    markDirty();
    setConfig((prev) => ({
      ...prev,
      featuredProjects: {
        ...prev.featuredProjects,
        items: [...prev.featuredProjects.items, { projectId: pickProjectId }],
      },
    }));
    setPickProjectId('');
  };

  const moveFeatured = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= config.featuredProjects.items.length) return;
    markDirty();
    setConfig((prev) => {
      const items = [...prev.featuredProjects.items];
      const [moved] = items.splice(index, 1);
      items.splice(nextIdx, 0, moved);
      return { ...prev, featuredProjects: { ...prev.featuredProjects, items } };
    });
  };

  const inputCls =
    'mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/20';
  const labelCls = 'block font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-muted';

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        Loading Homepage Management…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => void handleFileSelected(e)}
      />

      {/* Sticky Header Bar */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            Corporate Website CMS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-ink sm:text-4xl">
            Homepage Management
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Badge tone={hasUnpublished ? 'accent' : 'available'}>
              {hasUnpublished ? 'Unpublished Draft Changes' : 'Published in Sync'}
            </Badge>
            {publishedAt ? (
              <span className="font-mono text-[10px] text-ink-muted">
                Last published: {new Date(publishedAt).toLocaleString()}
              </span>
            ) : (
              <span className="font-mono text-[10px] text-ink-muted">
                Default homepage active until published
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleRevert()}
            disabled={saving !== null || !hasPublishedOnce || !hasUnpublished}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Revert</span>
          </Button>
          <Link
            to={ROUTES.admin.homepagePreview}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview Changes</span>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleSaveDraft()}
            disabled={saving !== null}
          >
            {saving === 'draft' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Save Draft</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handlePublish()}
            disabled={saving !== null}
          >
            {saving === 'publish' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Publish Homepage</span>
          </Button>
        </div>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className="rounded-sm border border-status-available/35 bg-status-available/10 px-4 py-2.5 text-xs font-medium text-brand"
        >
          {statusMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-sm border border-status-sold/35 bg-status-sold-bg px-4 py-2.5 text-xs font-medium text-status-sold"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Homepage configuration sections"
        className="flex gap-1 overflow-x-auto border-b border-border pb-px"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 cursor-pointer border-b-2 px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
              tab === t.id
                ? 'border-[#7B5822] text-[#1A3128]'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
            {t.id === 'popup' ? (
              <span
                className={`ml-2 inline-block rounded-xs px-1.5 py-0.5 text-[9px] font-semibold ${
                  config.featuredPopup.enabled
                    ? 'bg-status-available/15 text-brand'
                    : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {config.featuredPopup.enabled ? 'ON' : 'OFF'}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* HERO TAB */}
      {tab === 'hero' ? (
        <Surface variant="elevated" className="space-y-5 p-6">
          <h2 className="font-display text-2xl font-medium text-ink">Hero Banner</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Eyebrow</label>
              <input
                type="text"
                className={inputCls}
                value={config.hero.eyebrow}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Image Caption</label>
              <input
                type="text"
                className={inputCls}
                value={config.hero.caption}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({ ...p, hero: { ...p.hero, caption: e.target.value } }));
                }}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Headline</label>
            <input
              type="text"
              className={inputCls}
              value={config.hero.headline}
              onChange={(e) => {
                markDirty();
                setConfig((p) => ({ ...p, hero: { ...p.hero, headline: e.target.value } }));
              }}
            />
          </div>
          <div>
            <label className={labelCls}>Subtitle / Description</label>
            <textarea
              rows={3}
              className={inputCls}
              value={config.hero.subheadline}
              onChange={(e) => {
                markDirty();
                setConfig((p) => ({ ...p, hero: { ...p.hero, subheadline: e.target.value } }));
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Primary CTA Label</label>
              <input
                type="text"
                className={inputCls}
                value={config.hero.primaryCta.label}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    hero: {
                      ...p.hero,
                      primaryCta: { ...p.hero.primaryCta, label: e.target.value },
                    },
                  }));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Primary CTA Link</label>
              <input
                type="text"
                className={inputCls}
                value={config.hero.primaryCta.href}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    hero: {
                      ...p.hero,
                      primaryCta: { ...p.hero.primaryCta, href: e.target.value },
                    },
                  }));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Secondary CTA Label</label>
              <input
                type="text"
                className={inputCls}
                value={config.hero.secondaryCta.label}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    hero: {
                      ...p.hero,
                      secondaryCta: { ...p.hero.secondaryCta, label: e.target.value },
                    },
                  }));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Secondary CTA Link</label>
              <input
                type="text"
                className={inputCls}
                value={config.hero.secondaryCta.href}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    hero: {
                      ...p.hero,
                      secondaryCta: { ...p.hero.secondaryCta, href: e.target.value },
                    },
                  }));
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 border-t border-border pt-5 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Background Image</label>
              <div className="mt-2 overflow-hidden rounded-sm border border-border bg-surface-muted">
                <img
                  src={config.hero.image.url}
                  alt={config.hero.image.alt}
                  style={{ objectPosition: config.hero.focalPoint }}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                disabled={uploadingKey === 'hero'}
                onClick={() => triggerUpload('hero')}
              >
                {uploadingKey === 'hero' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Replace Hero Image</span>
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Focal Position</label>
                <select
                  className={inputCls}
                  value={config.hero.focalPoint}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({ ...p, hero: { ...p.hero, focalPoint: e.target.value } }));
                  }}
                >
                  {FOCAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  Overlay Darkness ({Math.round(config.hero.overlayOpacity * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.25}
                  max={0.9}
                  step={0.05}
                  className="mt-2 w-full accent-[#1A3128]"
                  value={config.hero.overlayOpacity}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({
                      ...p,
                      hero: { ...p.hero, overlayOpacity: Number(e.target.value) },
                    }));
                  }}
                />
              </div>
              <div>
                <label className={labelCls}>Image Alt Text</label>
                <input
                  type="text"
                  className={inputCls}
                  value={config.hero.image.alt}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({
                      ...p,
                      hero: {
                        ...p.hero,
                        image: { ...p.hero.image, alt: e.target.value },
                      },
                    }));
                  }}
                />
              </div>
            </div>
          </div>
        </Surface>
      ) : null}

      {/* SECTIONS TAB */}
      {tab === 'sections' ? (
        <div className="space-y-4">
          {config.sections.map((sec, idx) => (
            <Surface key={sec.id} variant="elevated" className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-accent">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display text-xl font-medium text-ink">{sec.label}</h3>
                  <Badge tone={sec.enabled ? 'available' : 'neutral'}>
                    {sec.enabled ? 'Visible' : 'Hidden'}
                  </Badge>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Move ${sec.label} up`}
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong text-ink hover:bg-surface-muted disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${sec.label} down`}
                    disabled={idx === config.sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong text-ink hover:bg-surface-muted disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSection(sec.id, { enabled: !sec.enabled })}
                    className="ml-1 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-border-strong px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink hover:bg-surface-muted"
                  >
                    {sec.enabled ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Eyebrow</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={sec.eyebrow ?? ''}
                    onChange={(e) => updateSection(sec.id, { eyebrow: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Heading</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={sec.headline ?? ''}
                    onChange={(e) => updateSection(sec.id, { headline: e.target.value })}
                  />
                </div>
                {sec.id === 'overview' ? (
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Paragraphs (one per blank line)</label>
                    <textarea
                      rows={4}
                      className={inputCls}
                      value={(sec.paragraphs ?? []).join('\n\n')}
                      onChange={(e) =>
                        updateSection(sec.id, {
                          paragraphs: e.target.value
                            .split(/\n{2,}/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </div>
                ) : sec.id !== 'stats' && sec.id !== 'projects' ? (
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Description</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={sec.description ?? ''}
                      onChange={(e) => updateSection(sec.id, { description: e.target.value })}
                    />
                  </div>
                ) : null}

                {sec.image ? (
                  <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                    <img
                      src={sec.image.url}
                      alt={sec.image.alt}
                      className="h-16 w-24 rounded-sm border border-border object-cover"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={uploadingKey === `section:${sec.id}`}
                      onClick={() => triggerUpload(`section:${sec.id}`)}
                    >
                      {uploadingKey === `section:${sec.id}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Replace Section Image</span>
                    </Button>
                  </div>
                ) : null}
              </div>
            </Surface>
          ))}
        </div>
      ) : null}

      {/* FEATURED PROJECTS TAB */}
      {tab === 'featured' ? (
        <Surface variant="elevated" className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-medium text-ink">Featured Projects</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Only published projects can appear here. Leave the list empty to display all
                published projects automatically.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink">
              <input
                type="checkbox"
                checked={config.featuredProjects.enabled}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    featuredProjects: { ...p.featuredProjects, enabled: e.target.checked },
                  }));
                }}
                className="h-4 w-4 accent-[#1A3128]"
              />
              <span>Show Section</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <select
              className="h-10 min-w-[240px] flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm text-ink"
              value={pickProjectId}
              onChange={(e) => setPickProjectId(e.target.value)}
            >
              <option value="">Select a published project to add…</option>
              {publishedProjects
                .filter((p) => !config.featuredProjects.items.some((i) => i.projectId === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.locationLabel})
                  </option>
                ))}
            </select>
            <Button variant="secondary" size="sm" onClick={addFeaturedProject} disabled={!pickProjectId}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Project</span>
            </Button>
          </div>

          {config.featuredProjects.items.length === 0 ? (
            <p className="rounded-sm border border-dashed border-border-strong bg-surface-muted/40 px-4 py-6 text-center text-xs text-ink-muted">
              No custom order set — all {publishedProjects.length} published project(s) will appear
              in default order.
            </p>
          ) : (
            <div className="space-y-3">
              {config.featuredProjects.items.map((item, idx) => {
                const proj = publishedProjects.find((p) => p.id === item.projectId);
                return (
                  <div
                    key={item.projectId}
                    className="space-y-3 rounded-sm border border-border bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display text-lg font-medium text-ink">
                        {proj ? proj.name : `Unavailable project (${item.projectId})`}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveFeatured(idx, -1)}
                          aria-label="Move featured project up"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === config.featuredProjects.items.length - 1}
                          onClick={() => moveFeatured(idx, 1)}
                          aria-label="Move featured project down"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markDirty();
                            setConfig((p) => ({
                              ...p,
                              featuredProjects: {
                                ...p.featuredProjects,
                                items: p.featuredProjects.items.filter((_, i) => i !== idx),
                              },
                            }));
                          }}
                          aria-label="Remove featured project"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-status-sold/40 text-status-sold hover:bg-status-sold-bg"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelCls}>Display Title Override (optional)</label>
                        <input
                          type="text"
                          className={inputCls}
                          placeholder={proj?.name ?? ''}
                          value={item.titleOverride ?? ''}
                          onChange={(e) => {
                            markDirty();
                            setConfig((p) => ({
                              ...p,
                              featuredProjects: {
                                ...p.featuredProjects,
                                items: p.featuredProjects.items.map((it, i) =>
                                  i === idx ? { ...it, titleOverride: e.target.value } : it,
                                ),
                              },
                            }));
                          }}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Short Description Override (optional)</label>
                        <input
                          type="text"
                          className={inputCls}
                          placeholder={proj?.subtitle ?? ''}
                          value={item.descriptionOverride ?? ''}
                          onChange={(e) => {
                            markDirty();
                            setConfig((p) => ({
                              ...p,
                              featuredProjects: {
                                ...p.featuredProjects,
                                items: p.featuredProjects.items.map((it, i) =>
                                  i === idx ? { ...it, descriptionOverride: e.target.value } : it,
                                ),
                              },
                            }));
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Surface>
      ) : null}

      {/* CONTACT & FOOTER TAB */}
      {tab === 'contact' ? (
        <div className="space-y-5">
          <Surface variant="elevated" className="space-y-4 p-6">
            <h2 className="font-display text-2xl font-medium text-ink">Homepage Contact Section</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Eyebrow</label>
                <input
                  type="text"
                  className={inputCls}
                  value={config.contact.eyebrow}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({ ...p, contact: { ...p.contact, eyebrow: e.target.value } }));
                  }}
                />
              </div>
              <div>
                <label className={labelCls}>Submit Button Label</label>
                <input
                  type="text"
                  className={inputCls}
                  value={config.contact.submitLabel}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({
                      ...p,
                      contact: { ...p.contact, submitLabel: e.target.value },
                    }));
                  }}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Heading</label>
              <input
                type="text"
                className={inputCls}
                value={config.contact.headline}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({ ...p, contact: { ...p.contact, headline: e.target.value } }));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <textarea
                rows={2}
                className={inputCls}
                value={config.contact.description}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    contact: { ...p.contact, description: e.target.value },
                  }));
                }}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Phone Override (optional)</label>
                <input
                  type="text"
                  className={inputCls}
                  value={config.contact.phone}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({ ...p, contact: { ...p.contact, phone: e.target.value } }));
                  }}
                />
              </div>
              <div>
                <label className={labelCls}>Email Override (optional)</label>
                <input
                  type="email"
                  className={inputCls}
                  value={config.contact.email}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({ ...p, contact: { ...p.contact, email: e.target.value } }));
                  }}
                />
              </div>
              <div>
                <label className={labelCls}>Office Address Override (optional)</label>
                <input
                  type="text"
                  className={inputCls}
                  value={config.contact.officeAddress}
                  onChange={(e) => {
                    markDirty();
                    setConfig((p) => ({
                      ...p,
                      contact: { ...p.contact, officeAddress: e.target.value },
                    }));
                  }}
                />
              </div>
            </div>
          </Surface>

          <Surface variant="elevated" className="space-y-4 p-6">
            <h2 className="font-display text-2xl font-medium text-ink">Footer Content</h2>
            <div>
              <label className={labelCls}>Footer Introduction</label>
              <textarea
                rows={3}
                className={inputCls}
                value={config.footer.introduction}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    footer: { ...p.footer, introduction: e.target.value },
                  }));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Copyright Line Override (optional)</label>
              <input
                type="text"
                className={inputCls}
                placeholder="© 2027 Meraki Prop Solutions."
                value={config.footer.copyrightText}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    footer: { ...p.footer, copyrightText: e.target.value },
                  }));
                }}
              />
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <label className={labelCls}>Footer Links</label>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    markDirty();
                    setConfig((p) => ({
                      ...p,
                      footer: {
                        ...p.footer,
                        links: [...p.footer.links, { label: 'New Link', href: '#' }],
                      },
                    }));
                  }}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Link</span>
                </Button>
              </div>
              {config.footer.links.map((link, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    className="h-9 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm"
                    value={link.label}
                    onChange={(e) => {
                      markDirty();
                      setConfig((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          links: p.footer.links.map((l, i) =>
                            i === idx ? { ...l, label: e.target.value } : l,
                          ),
                        },
                      }));
                    }}
                  />
                  <input
                    type="text"
                    className="h-9 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm"
                    value={link.href}
                    onChange={(e) => {
                      markDirty();
                      setConfig((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          links: p.footer.links.map((l, i) =>
                            i === idx ? { ...l, href: e.target.value } : l,
                          ),
                        },
                      }));
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Remove footer link"
                    onClick={() => {
                      markDirty();
                      setConfig((p) => ({
                        ...p,
                        footer: {
                          ...p.footer,
                          links: p.footer.links.filter((_, i) => i !== idx),
                        },
                      }));
                    }}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-status-sold/40 text-status-sold hover:bg-status-sold-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      ) : null}

      {/* FEATURED PROJECT POPUP TAB */}
      {tab === 'popup' ? (
        <Surface variant="elevated" className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#7B5822]" aria-hidden="true" />
                <h2 className="font-display text-2xl font-medium text-ink">
                  Featured Project Popup
                </h2>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Default is OFF. Appears ONLY on the corporate homepage (never on project microsites
                or Admin pages).
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={config.featuredPopup.enabled}
                onClick={() => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    featuredPopup: { ...p.featuredPopup, enabled: !p.featuredPopup.enabled },
                  }));
                }}
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm border px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                  config.featuredPopup.enabled
                    ? 'border-[#1A3128] bg-[#1A3128] text-[#FAF8F4]'
                    : 'border-border-strong bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                <span>{config.featuredPopup.enabled ? 'ON' : 'OFF'}</span>
              </button>
              <Button variant="secondary" size="sm" onClick={() => setShowPopupPreview(true)}>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview Popup</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Target Published Project</label>
              <select
                className={inputCls}
                value={config.featuredPopup.projectId}
                onChange={(e) => {
                  const id = e.target.value;
                  const proj = publishedProjects.find((p) => p.id === id);
                  markDirty();
                  setConfig((prev) => ({
                    ...prev,
                    featuredPopup: {
                      ...prev.featuredPopup,
                      projectId: id,
                      headline: prev.featuredPopup.headline || proj?.name || '',
                      description: prev.featuredPopup.description || proj?.subtitle || '',
                      imageUrl: prev.featuredPopup.imageUrl || proj?.heroMedia?.url || '',
                    },
                  }));
                }}
              >
                <option value="">Select a published project…</option>
                {publishedProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.locationLabel})
                  </option>
                ))}
              </select>
              {publishedProjects.length === 0 ? (
                <p className="mt-1.5 text-[11px] text-[#7B5822]">
                  No published projects yet. Publish a project before enabling the popup.
                </p>
              ) : null}
            </div>

            <div>
              <label className={labelCls}>CTA Label</label>
              <input
                type="text"
                className={inputCls}
                value={config.featuredPopup.ctaLabel}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    featuredPopup: { ...p.featuredPopup, ctaLabel: e.target.value },
                  }));
                }}
              />
            </div>

            <div>
              <label className={labelCls}>Display Delay (seconds)</label>
              <input
                type="number"
                min={0}
                max={60}
                className={inputCls}
                value={config.featuredPopup.delaySeconds}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    featuredPopup: {
                      ...p.featuredPopup,
                      delaySeconds: Math.min(60, Math.max(0, Number(e.target.value) || 0)),
                    },
                  }));
                }}
              />
            </div>

            <div>
              <label className={labelCls}>Display Frequency</label>
              <select
                className={inputCls}
                value={config.featuredPopup.frequency}
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    featuredPopup: {
                      ...p.featuredPopup,
                      frequency: e.target.value as PopupFrequency,
                    },
                  }));
                }}
              >
                <option value="once_per_session">Once per browser session</option>
                <option value="once_per_day">Once per day</option>
                <option value="every_visit">Every homepage visit</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Popup Headline</label>
            <input
              type="text"
              className={inputCls}
              placeholder="e.g. Discover Our Flagship Sanctuary"
              value={config.featuredPopup.headline}
              onChange={(e) => {
                markDirty();
                setConfig((p) => ({
                  ...p,
                  featuredPopup: { ...p.featuredPopup, headline: e.target.value },
                }));
              }}
            />
          </div>

          <div>
            <label className={labelCls}>Short Description</label>
            <textarea
              rows={3}
              className={inputCls}
              value={config.featuredPopup.description}
              onChange={(e) => {
                markDirty();
                setConfig((p) => ({
                  ...p,
                  featuredPopup: { ...p.featuredPopup, description: e.target.value },
                }));
              }}
            />
          </div>

          <div className="flex flex-wrap items-start gap-4 border-t border-border pt-4">
            {config.featuredPopup.imageUrl ? (
              <img
                src={config.featuredPopup.imageUrl}
                alt={config.featuredPopup.imageAlt || 'Popup preview'}
                className="h-24 w-40 rounded-sm border border-border object-cover"
              />
            ) : null}
            <div className="flex-1 space-y-2">
              <label className={labelCls}>Promotional Image URL (or upload)</label>
              <input
                type="text"
                className={inputCls}
                value={config.featuredPopup.imageUrl}
                placeholder="Uses selected project hero image if left blank"
                onChange={(e) => {
                  markDirty();
                  setConfig((p) => ({
                    ...p,
                    featuredPopup: { ...p.featuredPopup, imageUrl: e.target.value },
                  }));
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={uploadingKey === 'popup'}
                onClick={() => triggerUpload('popup')}
              >
                {uploadingKey === 'popup' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Upload Promotional Image</span>
              </Button>
            </div>
          </div>
        </Surface>
      ) : null}

      {/* Admin Live Popup Preview Modal */}
      {showPopupPreview ? (
        <FeaturedProjectPopup
          config={config.featuredPopup}
          publishedProjects={publishedProjects}
          previewMode
          onPreviewClose={() => setShowPopupPreview(false)}
        />
      ) : null}
    </div>
  );
}
