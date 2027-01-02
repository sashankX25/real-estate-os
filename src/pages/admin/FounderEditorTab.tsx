import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  FolderOpen,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Surface } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import type { CmsMediaItem, FounderPageConfig } from '@/types';

export interface FounderEditorTabProps {
  readonly founder: FounderPageConfig;
  readonly onChange: (next: FounderPageConfig) => void;
  readonly onUploadRequest: (targetKey: string) => void;
  readonly uploadingKey: string | null;
}

const FOCAL_OPTIONS = [
  { value: '50% 20%', label: 'Top (Face Focus)' },
  { value: '50% 35%', label: 'Upper Center' },
  { value: '50% 50%', label: 'Center' },
  { value: '50% 75%', label: 'Lower Center' },
];

export function FounderEditorTab({
  founder,
  onChange,
  onUploadRequest,
  uploadingKey,
}: FounderEditorTabProps) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState<CmsMediaItem[]>([]);
  const [loadingLib, setLoadingLib] = useState(false);

  const patch = (partial: Partial<FounderPageConfig>) => {
    onChange({ ...founder, ...partial });
  };

  const openLibrary = async () => {
    setLibraryOpen(true);
    setLoadingLib(true);
    const res = await AdminCmsApi.listMedia();
    if (res.ok) {
      setLibraryItems(res.items.filter((m) => !m.isPrivate && m.mimeType.startsWith('image/')));
    }
    setLoadingLib(false);
  };

  const moveMilestone = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= founder.milestones.length) return;
    const next = [...founder.milestones];
    const [item] = next.splice(index, 1);
    next.splice(nextIdx, 0, item);
    patch({ milestones: next });
  };

  const hasName = Boolean(founder.fullName.trim());
  const inputCls =
    'mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/20';
  const labelCls = 'block font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-muted';

  return (
    <div className="space-y-5">
      {!hasName ? (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-sm border border-[#8C5C1C]/35 bg-[#F4ECDD] px-4 py-3 text-xs text-[#6B4411]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Client content required before publishing</p>
            <p className="mt-0.5 leading-relaxed">
              Enter the verified founder name, biography, and approved portrait before enabling the
              public <code>/founder</code> page. Empty or disabled founder pages never appear in
              public navigation or search sitemaps.
            </p>
          </div>
        </div>
      ) : null}

      <Surface variant="elevated" className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-medium text-ink">Founder Page Settings</h2>
              <Badge tone={founder.enabled && hasName ? 'available' : 'neutral'}>
                {founder.enabled && hasName ? 'Enabled' : 'Hidden'}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Manages the dedicated <code>/founder</code> page. Saves privately until you click
              Publish Homepage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={founder.enabled}
                onChange={(e) => patch({ enabled: e.target.checked })}
                className="h-4 w-4 accent-[#1A3128]"
              />
              <span>Enable Founder Page</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={founder.showInNav}
                onChange={(e) => patch({ showInNav: e.target.checked })}
                className="h-4 w-4 accent-[#1A3128]"
              />
              <span>Show in Nav &amp; Footer</span>
            </label>
            <Link
              to={ROUTES.admin.founderPreview}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview Founder Page</span>
            </Link>
          </div>
        </div>

        {/* Identity */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Full Name *</label>
            <input
              type="text"
              placeholder="Client-supplied founder name"
              className={inputCls}
              value={founder.fullName}
              onChange={(e) => patch({ fullName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Designation</label>
            <input
              type="text"
              placeholder="e.g. Founder & Principal Advisor"
              className={inputCls}
              value={founder.designation}
              onChange={(e) => patch({ designation: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Navigation Label</label>
            <input
              type="text"
              placeholder="Our Founder"
              className={inputCls}
              value={founder.navLabel}
              onChange={(e) => patch({ navLabel: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Introductory Headline</label>
            <input
              type="text"
              className={inputCls}
              value={founder.headline}
              onChange={(e) => patch({ headline: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Supporting Introduction</label>
            <input
              type="text"
              className={inputCls}
              value={founder.intro}
              onChange={(e) => patch({ intro: e.target.value })}
            />
          </div>
        </div>

        {/* Portrait & Media */}
        <div className="grid grid-cols-1 gap-5 border-t border-border pt-5 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label className={labelCls}>Founder Portrait</label>
            {founder.portraitUrl ? (
              <div className="mt-2 overflow-hidden rounded-sm border border-border bg-surface-muted">
                <img
                  src={founder.portraitUrl}
                  alt={founder.portraitAlt || founder.fullName || 'Founder portrait'}
                  style={{ objectPosition: founder.portraitFocalPoint || '50% 25%' }}
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
            ) : (
              <div className="mt-2 flex aspect-[4/5] items-center justify-center rounded-sm border border-dashed border-border-strong bg-surface-muted/40 px-4 text-center text-xs text-ink-muted">
                No portrait uploaded
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={uploadingKey === 'founderPortrait'}
                onClick={() => onUploadRequest('founderPortrait')}
              >
                {uploadingKey === 'founderPortrait' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{founder.portraitUrl ? 'Replace' : 'Upload Portrait'}</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void openLibrary()}>
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Media Library</span>
              </Button>
              {founder.portraitUrl ? (
                <button
                  type="button"
                  onClick={() => patch({ portraitUrl: '', portraitAlt: '' })}
                  className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.08em] text-status-sold underline"
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>

          <div className="space-y-4 sm:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Portrait Focal Point</label>
                <select
                  className={inputCls}
                  value={founder.portraitFocalPoint || '50% 25%'}
                  onChange={(e) => patch({ portraitFocalPoint: e.target.value })}
                >
                  {FOCAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Portrait Alt Text</label>
                <input
                  type="text"
                  className={inputCls}
                  value={founder.portraitAlt}
                  onChange={(e) => patch({ portraitAlt: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Short Biography</label>
              <textarea
                rows={3}
                className={inputCls}
                value={founder.shortBio}
                onChange={(e) => patch({ shortBio: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Long-form Biography Paragraphs (separate with blank line)</label>
              <textarea
                rows={5}
                className={inputCls}
                value={founder.biographyParagraphs.join('\n\n')}
                onChange={(e) =>
                  patch({
                    biographyParagraphs: e.target.value
                      .split(/\n{2,}/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>
        </div>
      </Surface>

      {/* Journey, Philosophy, Vision, Mission, Personal Message */}
      <Surface variant="elevated" className="space-y-4 p-6">
        <h3 className="font-display text-2xl font-medium text-ink">Narrative &amp; Vision</h3>
        <div>
          <label className={labelCls}>Professional Journey</label>
          <textarea
            rows={3}
            className={inputCls}
            value={founder.journey}
            onChange={(e) => patch({ journey: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Philosophy</label>
            <textarea
              rows={3}
              className={inputCls}
              value={founder.philosophy}
              onChange={(e) => patch({ philosophy: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Vision</label>
            <textarea
              rows={3}
              className={inputCls}
              value={founder.vision}
              onChange={(e) => patch({ vision: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Mission</label>
            <textarea
              rows={3}
              className={inputCls}
              value={founder.mission}
              onChange={(e) => patch({ mission: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Personal Message to Clients &amp; Partners</label>
          <textarea
            rows={3}
            className={inputCls}
            value={founder.personalMessage}
            onChange={(e) => patch({ personalMessage: e.target.value })}
          />
        </div>
      </Surface>

      {/* Milestones */}
      <Surface variant="elevated" className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-2xl font-medium text-ink">Milestones</h3>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              patch({
                milestones: [
                  ...founder.milestones,
                  { id: `ms-${Date.now().toString(36)}`, year: '', title: '', description: '' },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Milestone</span>
          </Button>
        </div>

        {founder.milestones.length === 0 ? (
          <p className="rounded-sm border border-dashed border-border-strong bg-surface-muted/40 px-4 py-5 text-center text-xs text-ink-muted">
            No milestones added yet. Leave empty until verified milestones are supplied.
          </p>
        ) : (
          <div className="space-y-3">
            {founder.milestones.map((m, idx) => (
              <div key={m.id} className="space-y-2.5 rounded-sm border border-border bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                    Milestone {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveMilestone(idx, -1)}
                      aria-label="Move milestone up"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-border-strong disabled:opacity-40"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === founder.milestones.length - 1}
                      onClick={() => moveMilestone(idx, 1)}
                      aria-label="Move milestone down"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-border-strong disabled:opacity-40"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patch({ milestones: founder.milestones.filter((_, i) => i !== idx) })
                      }
                      aria-label="Remove milestone"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-status-sold/40 text-status-sold hover:bg-status-sold-bg"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    placeholder="Year / Date"
                    className={inputCls}
                    value={m.year}
                    onChange={(e) =>
                      patch({
                        milestones: founder.milestones.map((it, i) =>
                          i === idx ? { ...it, year: e.target.value } : it,
                        ),
                      })
                    }
                  />
                  <input
                    type="text"
                    placeholder="Milestone title"
                    className={`${inputCls} sm:col-span-3`}
                    value={m.title}
                    onChange={(e) =>
                      patch({
                        milestones: founder.milestones.map((it, i) =>
                          i === idx ? { ...it, title: e.target.value } : it,
                        ),
                      })
                    }
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Verified description"
                  className={inputCls}
                  value={m.description}
                  onChange={(e) =>
                    patch({
                      milestones: founder.milestones.map((it, i) =>
                        i === idx ? { ...it, description: e.target.value } : it,
                      ),
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </Surface>

      {/* Contact CTA, Social Links & SEO */}
      <Surface variant="elevated" className="space-y-4 p-6">
        <h3 className="font-display text-2xl font-medium text-ink">CTA, Social Links &amp; SEO</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>CTA Label</label>
            <input
              type="text"
              className={inputCls}
              value={founder.ctaLabel}
              onChange={(e) => patch({ ctaLabel: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>CTA Destination</label>
            <input
              type="text"
              placeholder="/#enquire"
              className={inputCls}
              value={founder.ctaHref}
              onChange={(e) => patch({ ctaHref: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <label className={labelCls}>Optional Social Links</label>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                patch({ socialLinks: [...founder.socialLinks, { label: 'LinkedIn', url: '' }] })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Link</span>
            </Button>
          </div>
          {founder.socialLinks.map((sl, sIdx) => (
            <div key={sIdx} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Label (e.g. LinkedIn)"
                className="h-9 w-40 rounded-sm border border-border-strong bg-surface px-3 text-sm"
                value={sl.label}
                onChange={(e) =>
                  patch({
                    socialLinks: founder.socialLinks.map((it, i) =>
                      i === sIdx ? { ...it, label: e.target.value } : it,
                    ),
                  })
                }
              />
              <input
                type="url"
                placeholder="https://..."
                className="h-9 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm"
                value={sl.url}
                onChange={(e) =>
                  patch({
                    socialLinks: founder.socialLinks.map((it, i) =>
                      i === sIdx ? { ...it, url: e.target.value } : it,
                    ),
                  })
                }
              />
              <button
                type="button"
                aria-label="Remove social link"
                onClick={() =>
                  patch({ socialLinks: founder.socialLinks.filter((_, i) => i !== sIdx) })
                }
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-status-sold/40 text-status-sold hover:bg-status-sold-bg"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>SEO Page Title</label>
            <input
              type="text"
              className={inputCls}
              value={founder.seo.title}
              onChange={(e) => patch({ seo: { ...founder.seo, title: e.target.value } })}
            />
          </div>
          <div>
            <label className={labelCls}>Canonical URL (optional)</label>
            <input
              type="url"
              placeholder="Defaults to /founder"
              className={inputCls}
              value={founder.seo.canonicalUrl}
              onChange={(e) => patch({ seo: { ...founder.seo, canonicalUrl: e.target.value } })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>SEO Meta Description</label>
            <textarea
              rows={2}
              className={inputCls}
              value={founder.seo.description}
              onChange={(e) => patch({ seo: { ...founder.seo, description: e.target.value } })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Social Sharing Image URL (defaults to portrait)</label>
            <input
              type="url"
              className={inputCls}
              value={founder.seo.ogImageUrl}
              onChange={(e) => patch({ seo: { ...founder.seo, ogImageUrl: e.target.value } })}
            />
          </div>
        </div>
      </Surface>

      {/* Media Library Picker Modal */}
      {libraryOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLibraryOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80svh] w-full max-w-3xl overflow-y-auto rounded-sm border border-border-strong bg-canvas p-6 shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-2xl font-medium text-ink">Select Portrait</h3>
              <Button variant="ghost" size="sm" onClick={() => setLibraryOpen(false)}>
                Close
              </Button>
            </div>
            {loadingLib ? (
              <p className="py-10 text-center font-mono text-xs text-ink-muted">Loading media…</p>
            ) : libraryItems.length === 0 ? (
              <p className="py-10 text-center text-xs text-ink-muted">No public images uploaded yet.</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {libraryItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.publicUrl) {
                        patch({ portraitUrl: item.publicUrl, portraitAlt: item.alt || item.name });
                      }
                      setLibraryOpen(false);
                    }}
                    className="group cursor-pointer overflow-hidden rounded-sm border border-border bg-surface text-left hover:border-brand"
                  >
                    <img
                      src={item.publicUrl}
                      alt={item.alt || item.name}
                      className="aspect-square w-full object-cover"
                    />
                    <p className="truncate px-2 py-1.5 font-mono text-[10px] text-ink-muted">
                      {item.name}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
