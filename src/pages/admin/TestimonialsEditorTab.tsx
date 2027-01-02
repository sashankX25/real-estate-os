import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { TestimonialsSection } from '@/components/sections/TestimonialsSection';
import { Badge, Button, Surface } from '@/components/ui';
import type { TestimonialItem, TestimonialsSectionConfig } from '@/types';

export interface TestimonialsEditorTabProps {
  readonly testimonials: TestimonialsSectionConfig;
  readonly onChange: (next: TestimonialsSectionConfig) => void;
  readonly onUploadRequest: (targetKey: string) => void;
  readonly uploadingKey: string | null;
}

export function TestimonialsEditorTab({
  testimonials,
  onChange,
  onUploadRequest,
  uploadingKey,
}: TestimonialsEditorTabProps) {
  const patch = (partial: Partial<TestimonialsSectionConfig>) => {
    onChange({ ...testimonials, ...partial });
  };

  const updateItem = (index: number, partial: Partial<TestimonialItem>) => {
    patch({
      items: testimonials.items.map((it, i) => (i === index ? { ...it, ...partial } : it)),
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= testimonials.items.length) return;
    const next = [...testimonials.items];
    const [item] = next.splice(index, 1);
    next.splice(nextIdx, 0, item);
    patch({ items: next });
  };

  const eligibleCount = testimonials.items.filter(
    (t) => t.approved && t.permissionConfirmed && t.published && t.quote.trim() && t.name.trim(),
  ).length;

  const inputCls =
    'mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/20';
  const labelCls = 'block font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-muted';

  return (
    <div className="space-y-5">
      <Surface variant="elevated" className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-medium text-ink">
                Homepage Testimonials
              </h2>
              <Badge tone={testimonials.enabled && eligibleCount > 0 ? 'available' : 'neutral'}>
                {eligibleCount} Public
              </Badge>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Appears immediately above the Corporate Footer. A quote is shown publicly ONLY when
              marked Approved, Permission Confirmed, and Published.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={testimonials.enabled}
                onChange={(e) => patch({ enabled: e.target.checked })}
                className="h-4 w-4 accent-[#1A3128]"
              />
              <span>Enable Section</span>
            </label>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                patch({
                  items: [
                    ...testimonials.items,
                    {
                      id: `tst-${Date.now().toString(36)}`,
                      quote: '',
                      name: '',
                      designation: '',
                      organization: '',
                      projectContext: '',
                      portraitUrl: '',
                      portraitAlt: '',
                      featured: false,
                      approved: false,
                      permissionConfirmed: false,
                      published: false,
                      sourceNote: '',
                    },
                  ],
                })
              }
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Testimonial</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Section Eyebrow</label>
            <input
              type="text"
              className={inputCls}
              value={testimonials.eyebrow}
              onChange={(e) => patch({ eyebrow: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Heading</label>
            <input
              type="text"
              className={inputCls}
              value={testimonials.headline}
              onChange={(e) => patch({ headline: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Supporting Introduction (optional)</label>
            <textarea
              rows={2}
              className={inputCls}
              value={testimonials.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </div>
        </div>
      </Surface>

      {testimonials.items.length === 0 ? (
        <Surface variant="elevated" className="py-10 text-center">
          <p className="text-sm font-medium text-ink">No testimonials added yet.</p>
          <p className="mt-1 text-xs text-ink-muted">
            The Testimonials section remains hidden on the corporate homepage until verified,
            permission-confirmed quotes are added and published.
          </p>
        </Surface>
      ) : (
        <div className="space-y-4">
          {testimonials.items.map((item, idx) => {
            const isPublicReady =
              item.approved && item.permissionConfirmed && item.published && item.quote.trim() && item.name.trim();
            const needsChecks = item.published && (!item.approved || !item.permissionConfirmed);
            return (
              <Surface key={item.id} variant="elevated" className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-accent">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display text-xl font-medium text-ink">
                      {item.name.trim() || 'Untitled Quote'}
                    </span>
                    <Badge tone={isPublicReady ? 'available' : 'neutral'}>
                      {isPublicReady ? 'Live Eligible' : 'Private Draft'}
                    </Badge>
                    {item.featured ? <Badge tone="accent">Featured</Badge> : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="Move testimonial up"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === testimonials.items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="Move testimonial down"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border-strong disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateItem(idx, { featured: !item.featured })}
                      aria-label="Toggle featured"
                      title="Feature testimonial"
                      className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border ${
                        item.featured
                          ? 'border-[#7B5822] bg-[#F4ECDD] text-[#7B5822]'
                          : 'border-border-strong text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patch({ items: testimonials.items.filter((_, i) => i !== idx) })
                      }
                      aria-label="Delete testimonial"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-status-sold/40 text-status-sold hover:bg-status-sold-bg"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {needsChecks ? (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-sm border border-[#8C5C1C]/35 bg-[#F4ECDD] px-3 py-2 text-xs text-[#6B4411]"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Hidden publicly until both &ldquo;Approved&rdquo; and &ldquo;Permission
                      Confirmed&rdquo; are checked.
                    </span>
                  </div>
                ) : null}

                <div>
                  <label className={labelCls}>Quote / Testimonial *</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    placeholder="Verified client quote"
                    value={item.quote}
                    onChange={(e) => updateItem(idx, { quote: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>Name *</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={item.name}
                      onChange={(e) => updateItem(idx, { name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Designation</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={item.designation}
                      onChange={(e) => updateItem(idx, { designation: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Company (optional)</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={item.organization ?? ''}
                      onChange={(e) => updateItem(idx, { organization: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Project / Context (opt)</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={item.projectContext ?? ''}
                      onChange={(e) => updateItem(idx, { projectContext: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3">
                  {item.portraitUrl ? (
                    <img
                      src={item.portraitUrl}
                      alt={item.portraitAlt || item.name}
                      className="h-12 w-12 rounded-full border border-border object-cover"
                    />
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={uploadingKey === `testimonial:${idx}`}
                    onClick={() => onUploadRequest(`testimonial:${idx}`)}
                  >
                    {uploadingKey === `testimonial:${idx}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{item.portraitUrl ? 'Replace Portrait' : 'Upload Portrait (opt)'}</span>
                  </Button>
                  {item.portraitUrl ? (
                    <button
                      type="button"
                      onClick={() => updateItem(idx, { portraitUrl: '', portraitAlt: '' })}
                      className="cursor-pointer font-mono text-[10px] uppercase text-status-sold underline"
                    >
                      Remove
                    </button>
                  ) : null}
                  <input
                    type="text"
                    placeholder="Portrait alt text"
                    className="h-9 min-w-[200px] flex-1 rounded-sm border border-border-strong bg-surface px-3 text-xs"
                    value={item.portraitAlt ?? ''}
                    onChange={(e) => updateItem(idx, { portraitAlt: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={item.approved}
                        onChange={(e) => updateItem(idx, { approved: e.target.checked })}
                        className="h-4 w-4 accent-[#1A3128]"
                      />
                      <span>Approved</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={item.permissionConfirmed}
                        onChange={(e) =>
                          updateItem(idx, { permissionConfirmed: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1A3128]"
                      />
                      <span>Permission Confirmed</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={item.published}
                        onChange={(e) => updateItem(idx, { published: e.target.checked })}
                        className="h-4 w-4 accent-[#1A3128]"
                      />
                      <span>Published</span>
                    </label>
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Internal source / permission note (Admin-only, never public)"
                      className="block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink"
                      value={item.sourceNote ?? ''}
                      onChange={(e) => updateItem(idx, { sourceNote: e.target.value })}
                    />
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}

      {eligibleCount > 0 && testimonials.enabled ? (
        <div className="overflow-hidden rounded-sm border border-border-strong">
          <p className="border-b border-border bg-[#F7F3EA] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Live Section Preview (as rendered above Corporate Footer)
          </p>
          <TestimonialsSection
            enabled
            eyebrow={testimonials.eyebrow}
            headline={testimonials.headline}
            description={testimonials.description}
            items={testimonials.items}
            requirePermissionFlag
          />
        </div>
      ) : null}
    </div>
  );
}
