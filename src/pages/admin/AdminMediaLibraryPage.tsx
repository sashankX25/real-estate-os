import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Badge, Button, Surface } from '@/components/ui';
import { useDocumentMeta } from '@/hooks';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import { CMS_MEDIA_LIMITS, formatBytes, validateCmsMediaFile } from '@/lib/cms';
import type { CmsMediaFolder, CmsMediaItem } from '@/types';

const FOLDERS: readonly { readonly id: CmsMediaFolder | 'all'; readonly label: string }[] = [
  { id: 'all', label: 'All Media' },
  { id: 'projects', label: 'Projects' },
  { id: 'maps', label: 'Maps' },
  { id: 'masterplans', label: 'Masterplans' },
  { id: 'documents', label: 'Documents' },
  { id: 'branding', label: 'Branding' },
  { id: 'general', label: 'General' },
];

function MediaThumb({ item }: { readonly item: CmsMediaItem }) {
  if (item.kind === 'document' || item.isPrivate) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-1 bg-[#F4EFE4] text-accent">
        {item.isPrivate ? (
          <Lock className="h-8 w-8" aria-hidden="true" />
        ) : (
          <FileText className="h-9 w-9" aria-hidden="true" />
        )}
        <span className="font-mono text-[9px] uppercase tracking-[0.08em]">
          {item.isPrivate ? 'Private Bucket' : 'PDF'}
        </span>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] overflow-hidden bg-surface-muted">
      {item.publicUrl ? (
        <img
          src={item.publicUrl}
          alt={item.alt}
          style={{ objectPosition: item.focalPoint || '50% 50%' }}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-ink-muted">
          <ImageIcon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function MediaPickerModal({
  open,
  filterKind,
  defaultFolder,
  acceptRasterOnly = false,
  onSelect,
  onClose,
}: {
  readonly open: boolean;
  readonly filterKind?: 'image' | 'document';
  readonly defaultFolder?: CmsMediaFolder;
  readonly acceptRasterOnly?: boolean;
  readonly onSelect: (item: CmsMediaItem, persistentUrl: string | null) => void;
  readonly onClose: () => void;
}) {
  const [allItems, setAllItems] = useState<CmsMediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await AdminCmsApi.listMedia();
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setAllItems(res.items);
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  if (!open) return null;

  const items = allItems.filter((item) => {
    if (filterKind === 'image' && item.kind === 'document') return false;
    if (filterKind === 'document' && item.kind !== 'document') return false;
    if (acceptRasterOnly && item.kind !== 'image') return false;
    if (query.trim() && !item.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    const checked = await validateCmsMediaFile(file);
    if (!checked.ok) {
      setUploading(false);
      setError(checked.error);
      return;
    }
    if (
      acceptRasterOnly &&
      !['image/png', 'image/jpeg', 'image/webp'].includes(checked.mimeType)
    ) {
      setUploading(false);
      setError('Allowed masterplan formats: PNG, JPG/JPEG, and WebP.');
      return;
    }
    const res = await AdminCmsApi.uploadMediaFile(checked.blob, {
      name: file.name,
      mimeType: checked.mimeType,
      folder: defaultFolder ?? (filterKind === 'document' ? 'documents' : 'projects'),
      width: checked.width,
      height: checked.height,
      isPrivate: filterKind === 'document',
    });
    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAllItems((prev) => [res.item, ...prev]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select media asset"
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85svh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-border-strong bg-canvas shadow-md"
      >
        <div className="flex items-center justify-between border-b border-border bg-[#F7F3EA] px-5 py-3.5">
          <h3 className="font-display text-2xl font-medium text-ink">Select from Shared Media Library</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border text-ink-secondary hover:bg-surface-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search uploads..."
              className="block w-full rounded-sm border border-border-strong bg-surface py-1.5 pl-8 pr-3 text-xs text-ink"
            />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={
              filterKind === 'document'
                ? 'application/pdf,.pdf'
                : acceptRasterOnly
                  ? 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'
                  : 'image/png,image/jpeg,image/webp,image/svg+xml'
            }
            onChange={(e) => void handleUpload(e)}
            className="hidden"
          />
          <Button variant="primary" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading to Storage…' : 'Upload New'}</span>
          </Button>
        </div>

        {error ? (
          <p role="alert" className="mx-5 mt-3 rounded-sm bg-status-sold-bg px-3 py-2 text-xs text-status-sold">
            {error}
          </p>
        ) : null}

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 font-mono text-xs text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              Loading shared media…
            </div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-xs text-ink-muted">
              No matching media uploaded yet. Click &ldquo;Upload New&rdquo; to store in Supabase Storage.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item, item.isPrivate ? null : item.publicUrl ?? null);
                    onClose();
                  }}
                  className="cursor-pointer overflow-hidden rounded-sm border border-border-strong bg-surface text-left transition-colors hover:border-brand"
                >
                  <MediaThumb item={item} />
                  <div className="p-2.5">
                    <p className="truncate text-xs font-medium text-ink">{item.name}</p>
                    <p className="font-mono text-[10px] text-ink-muted">{formatBytes(item.sizeBytes)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminMediaLibraryPage() {
  useDocumentMeta({
    title: 'Media Library — Meraki Prop Solutions CMS',
    description: 'Persistent Supabase Storage media library for public imagery and private gated PDFs.',
  });

  const [allItems, setAllItems] = useState<CmsMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [folder, setFolder] = useState<CmsMediaFolder | 'all'>('all');
  const [uploadFolder, setUploadFolder] = useState<CmsMediaFolder>('projects');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    const res = await AdminCmsApi.listMedia();
    setLoading(false);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setAllItems(res.items);
  }, []);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const items = allItems.filter((item) => {
    if (folder !== 'all' && item.folder !== folder) return false;
    if (query.trim() && !item.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const selected = items.find((i) => i.id === selectedId) ?? null;

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    const checked = await validateCmsMediaFile(file);
    if (!checked.ok) {
      setUploading(false);
      setFeedback({ kind: 'error', text: checked.error });
      return;
    }
    const res = await AdminCmsApi.uploadMediaFile(checked.blob, {
      name: file.name,
      mimeType: checked.mimeType,
      folder: uploadFolder,
      width: checked.width,
      height: checked.height,
      isPrivate: checked.kind === 'document',
    });
    setUploading(false);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setAllItems((prev) => [res.item, ...prev]);
    setSelectedId(res.item.id);
    setFeedback({
      kind: 'success',
      text: `Uploaded "${res.item.name}" (${formatBytes(res.item.sizeBytes)}) to ${
        res.item.isPrivate ? 'private protected bucket' : 'public Supabase Storage'
      }.`,
    });
  };

  const handleMetaPatch = async (id: string, patch: Partial<Pick<CmsMediaItem, 'alt' | 'folder' | 'focalPoint'>>) => {
    const res = await AdminCmsApi.updateMediaMeta(id, patch);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setAllItems((prev) => prev.map((m) => (m.id === id ? res.item : m)));
  };

  const handleDelete = async (item: CmsMediaItem) => {
    const res = await AdminCmsApi.deleteMedia(item.id);
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }
    setAllItems((prev) => prev.filter((m) => m.id !== item.id));
    if (selectedId === item.id) setSelectedId(null);
    setFeedback({ kind: 'success', text: `Deleted "${item.name}" from shared Storage.` });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
            Shared Supabase Object Storage
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ink">Media Library</h1>
          <p className="mt-1 text-xs text-ink-secondary">
            PNG/JPG/WEBP up to {formatBytes(CMS_MEDIA_LIMITS.maxImageBytes)}, SVG up to{' '}
            {formatBytes(CMS_MEDIA_LIMITS.maxSvgBytes)}, private PDFs up to{' '}
            {formatBytes(CMS_MEDIA_LIMITS.maxPdfBytes)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Upload target folder"
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value as CmsMediaFolder)}
            className="h-9 rounded-sm border border-border-strong bg-surface px-2.5 text-xs text-ink"
          >
            {FOLDERS.filter((f) => f.id !== 'all').map((f) => (
              <option key={f.id} value={f.id}>
                Folder: {f.label}
              </option>
            ))}
          </select>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf,.png,.jpg,.jpeg,.webp,.svg,.pdf"
            onChange={(e) => void handleUpload(e)}
            className="hidden"
          />
          <Button variant="primary" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{uploading ? 'Uploading…' : 'Upload Media'}</span>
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FOLDERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFolder(f.id)}
              className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                folder === f.id
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files..."
            className="block w-full rounded-sm border border-border-strong bg-surface py-1.5 pl-8 pr-3 text-xs text-ink"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 font-mono text-xs text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              Loading shared media library…
            </div>
          ) : items.length === 0 ? (
            <Surface variant="elevated" className="py-16 text-center">
              <p className="font-display text-2xl font-medium text-ink">No media uploaded yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                Upload project photography, SVG maps, masterplans, or protected PDFs. Published
                images are served globally from Supabase Storage.
              </p>
            </Surface>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`cursor-pointer overflow-hidden rounded-sm border text-left transition-colors ${
                    selectedId === item.id
                      ? 'border-brand ring-2 ring-brand/20 bg-surface'
                      : 'border-border-strong bg-surface hover:border-brand/60'
                  }`}
                >
                  <MediaThumb item={item} />
                  <div className="p-3">
                    <p className="truncate text-xs font-semibold text-ink">{item.name}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-ink-muted">
                        {formatBytes(item.sizeBytes)}
                      </span>
                      <Badge tone="neutral" className="py-0 text-[9px]">
                        {item.isPrivate ? 'private' : item.folder}
                      </Badge>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <Surface variant="elevated" className="h-fit space-y-4 p-5 lg:col-span-4">
          <h2 className="border-b border-border pb-2.5 font-display text-2xl font-medium text-ink">
            Asset Details
          </h2>
          {selected ? (
            <div className="space-y-3">
              <MediaThumb item={selected} />
              <div className="space-y-1 font-mono text-[11px] text-ink-secondary">
                <div>Name: {selected.name}</div>
                <div>Type: {selected.mimeType}</div>
                <div>Size: {formatBytes(selected.sizeBytes)}</div>
                <div>Bucket: {selected.isPrivate ? 'Private (Signed URLs only)' : 'Public Media'}</div>
                {selected.width && selected.height ? (
                  <div>Dimensions: {selected.width}×{selected.height} px</div>
                ) : null}
              </div>
              <div>
                <label htmlFor="media-alt" className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                  Alt Text
                </label>
                <input
                  id="media-alt"
                  value={selected.alt}
                  onChange={(e) => {
                    const alt = e.target.value;
                    setAllItems((prev) => prev.map((m) => (m.id === selected.id ? { ...m, alt } : m)));
                  }}
                  onBlur={(e) => void handleMetaPatch(selected.id, { alt: e.target.value })}
                  className="mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="media-folder" className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                  Folder
                </label>
                <select
                  id="media-folder"
                  value={selected.folder}
                  onChange={(e) =>
                    void handleMetaPatch(selected.id, { folder: e.target.value as CmsMediaFolder })
                  }
                  className="mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink"
                >
                  {FOLDERS.filter((f) => f.id !== 'all').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center text-status-sold hover:bg-status-sold-bg"
                onClick={() => void handleDelete(selected)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Asset</span>
              </Button>
            </div>
          ) : (
            <p className="py-6 text-xs text-ink-muted">Select an asset to inspect or organise it.</p>
          )}
        </Surface>
      </div>
    </div>
  );
}
