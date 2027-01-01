import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { Badge, Button, Surface } from '@/components/ui';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import { validateCmsMediaFile } from '@/lib/cms';
import type { CmsMediaFolder, CmsMediaItem } from '@/types';

interface ManifestMediaEntry {
  readonly key: string;
  readonly id: string;
  readonly file: string;
  readonly mimeType: string;
  readonly folder: CmsMediaFolder;
  readonly alt: string;
  readonly isPrivate?: boolean;
}

interface DraftImportManifest {
  readonly schemaVersion: number;
  readonly projectId: string;
  readonly slug: string;
  readonly siteLocationId?: string;
  readonly media: readonly ManifestMediaEntry[];
  readonly draftPayload: Record<string, unknown>;
  readonly connectivityMap?: Record<string, unknown> | null;
  readonly connectivityDestinations?: readonly Record<string, unknown>[];
}

function resolvePlaceholders(value: unknown, uploadedByKey: Map<string, CmsMediaItem>): unknown {
  if (typeof value === 'string') {
    const m = value.match(/^\$MEDIA_(URL|ID|W|H|PATH|BUCKET|SIZE|MIME|NAME):([a-zA-Z0-9_-]+)$/);
    if (!m) return value;
    const [, field, key] = m;
    const item = uploadedByKey.get(key);
    if (!item) return value;
    switch (field) {
      case 'URL':
        return item.isPrivate ? undefined : item.publicUrl;
      case 'ID':
        return item.id;
      case 'W':
        return item.width ?? 1200;
      case 'H':
        return item.height ?? 800;
      case 'PATH':
        return item.storagePath;
      case 'BUCKET':
        return item.storageBucket;
      case 'SIZE':
        return item.sizeBytes;
      case 'MIME':
        return item.mimeType;
      case 'NAME':
        return item.name;
      default:
        return value;
    }
  }
  if (Array.isArray(value)) {
    return value.map((v) => resolvePlaceholders(v, uploadedByKey));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const resolved = resolvePlaceholders(v, uploadedByKey);
      if (resolved !== undefined) {
        out[k] = resolved;
      }
    }
    return out;
  }
  return value;
}

export interface ImportDraftPackageModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onImported: (project: { id: string; slug: string; name: string }) => void;
}

export function ImportDraftPackageModal({
  open,
  onClose,
  onImported,
}: ImportDraftPackageModalProps) {
  const filesInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const [manifest, setManifest] = useState<DraftImportManifest | null>(null);
  const [filesByName, setFilesByName] = useState<Map<string, File>>(new Map());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    id: string;
    name: string;
    slug: string;
    documentsCount: number;
    connectivityDestinationsCount: number;
    sourceReferencesCount: number;
    masterplanMarkersCount: number;
  } | null>(null);

  if (!open) return null;

  const resetState = () => {
    setManifest(null);
    setFilesByName(new Map());
    setProgress('');
    setError(null);
    setSuccess(null);
  };

  const handleSelectFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (selected.length === 0) return;

    setError(null);
    setSuccess(null);
    const map = new Map<string, File>();
    let manifestFile: File | null = null;
    for (const f of selected) {
      map.set(f.name, f);
      if (f.name === 'import_manifest.json') {
        manifestFile = f;
      }
    }

    if (!manifestFile) {
      setError('Missing import_manifest.json. Select the extracted bundle folder or include import_manifest.json with the asset files.');
      return;
    }

    try {
      const parsed = JSON.parse(await manifestFile.text()) as DraftImportManifest;
      if (!parsed || !parsed.projectId || !parsed.slug || !Array.isArray(parsed.media) || !parsed.draftPayload) {
        setError('Invalid import_manifest.json structure.');
        return;
      }
      setManifest(parsed);
      setFilesByName(map);
    } catch {
      setError('Could not parse import_manifest.json.');
    }
  };

  const missingFiles = manifest
    ? manifest.media.filter((entry) => !filesByName.has(entry.file))
    : [];

  const handleRunImport = async () => {
    if (!manifest || missingFiles.length > 0) return;
    setBusy(true);
    setError(null);

    try {
      const uploadedByKey = new Map<string, CmsMediaItem>();
      for (let i = 0; i < manifest.media.length; i++) {
        const entry = manifest.media[i];
        const file = filesByName.get(entry.file);
        if (!file) {
          throw new Error(`Missing required file: ${entry.file}`);
        }
        setProgress(`Uploading ${i + 1} / ${manifest.media.length}: ${entry.file}…`);
        const checked = await validateCmsMediaFile(file);
        if (!checked.ok) {
          throw new Error(`${entry.file}: ${checked.error}`);
        }
        const uploadRes = await AdminCmsApi.uploadMediaFile(checked.blob, {
          id: entry.id,
          name: entry.file,
          mimeType: checked.mimeType,
          folder: entry.folder,
          alt: entry.alt,
          width: checked.width,
          height: checked.height,
          isPrivate: Boolean(entry.isPrivate),
        });
        if (!uploadRes.ok) {
          throw new Error(`Failed uploading ${entry.file}: ${uploadRes.error}`);
        }
        uploadedByKey.set(entry.key, uploadRes.item);
      }

      setProgress('Saving unpublished draft project into Meraki Supabase…');
      const resolvedDraft = resolvePlaceholders(manifest.draftPayload, uploadedByKey) as Record<
        string,
        unknown
      >;
      const resolvedConnMap = manifest.connectivityMap
        ? (resolvePlaceholders(manifest.connectivityMap, uploadedByKey) as Record<string, unknown>)
        : null;
      const resolvedDests = (manifest.connectivityDestinations ?? []).map(
        (d) => resolvePlaceholders(d, uploadedByKey) as Record<string, unknown>,
      );

      const res = await AdminCmsApi.importDraftPackage({
        projectId: manifest.projectId,
        slug: manifest.slug,
        siteLocationId: manifest.siteLocationId,
        draftPayload: resolvedDraft,
        connectivityMap: resolvedConnMap,
        connectivityDestinations: resolvedDests,
      });

      if (!res.ok) {
        throw new Error(res.error);
      }

      setSuccess(res.project);
      setProgress('');
      onImported(res.project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Draft package import failed.');
      setProgress('');
    } finally {
      setBusy(false);
    }
  };

  const draftName =
    manifest && typeof manifest.draftPayload.name === 'string'
      ? manifest.draftPayload.name
      : manifest?.slug ?? '';
  const sourceRefsCount =
    manifest && Array.isArray(manifest.draftPayload.sourceReferences)
      ? manifest.draftPayload.sourceReferences.length
      : 0;
  const markersCount =
    manifest &&
    manifest.draftPayload.masterplanInteractive &&
    typeof manifest.draftPayload.masterplanInteractive === 'object' &&
    Array.isArray(
      (manifest.draftPayload.masterplanInteractive as { markers?: unknown[] }).markers,
    )
      ? (manifest.draftPayload.masterplanInteractive as { markers: unknown[] }).markers.length
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import draft project package"
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-deep/75 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <Surface
        variant="elevated"
        className="w-full max-w-2xl space-y-5 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
              Authenticated Server-Side Import · Draft Only
            </p>
            <h2 className="mt-1 font-display text-3xl font-medium text-ink">
              Import Draft Package
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close import dialog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border text-ink-secondary hover:bg-surface-muted disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-ink-secondary">
          Select the extracted bundle folder (containing <code>import_manifest.json</code>, project
          images, and the original brochure PDF). Images upload to public Storage, the brochure PDF
          uploads to the private bucket, and the project is saved strictly as an{' '}
          <strong>unpublished draft</strong>. Existing projects are never overwritten.
        </p>

        <input
          ref={filesInputRef}
          type="file"
          multiple
          accept=".json,.jpg,.jpeg,.png,.webp,.pdf"
          onChange={(e) => void handleSelectFiles(e)}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          webkitdirectory=""
          onChange={(e) => void handleSelectFiles(e)}
          className="hidden"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => folderInputRef.current?.click()}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Select Bundle Folder</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => filesInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Select Bundle Files</span>
          </Button>
          {manifest && !busy ? (
            <Button variant="ghost" size="sm" onClick={resetState}>
              Clear
            </Button>
          ) : null}
        </div>

        {manifest ? (
          <div className="space-y-3 rounded-sm border border-border-strong bg-surface p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-xl font-medium text-ink">{draftName}</span>
              <Badge tone={missingFiles.length === 0 ? 'available' : 'reserved'}>
                {manifest.media.length - missingFiles.length} / {manifest.media.length} files matched
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px] text-ink-secondary sm:grid-cols-4">
              <div>Slug: /{manifest.slug}</div>
              <div>Markers: {markersCount}</div>
              <div>Destinations: {manifest.connectivityDestinations?.length ?? 0}</div>
              <div>Sources: {sourceRefsCount}</div>
            </div>
            {missingFiles.length > 0 ? (
              <p className="text-[11px] text-status-reserved">
                Missing {missingFiles.length} file(s):{' '}
                {missingFiles.slice(0, 4).map((m) => m.file).join(', ')}
                {missingFiles.length > 4 ? '…' : ''}
              </p>
            ) : null}
          </div>
        ) : null}

        {progress ? (
          <div className="flex items-center gap-2 rounded-sm border border-border-strong bg-surface-muted px-4 py-2.5 font-mono text-[11px] text-ink">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
            <span>{progress}</span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-sm border border-status-sold/35 bg-status-sold-bg px-4 py-2.5 text-xs text-status-sold"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-sm border border-status-available/35 bg-status-available-bg px-4 py-2.5 text-xs text-status-available"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Created unpublished draft <strong>{success.name}</strong> (/{success.slug}) with{' '}
              {success.masterplanMarkersCount} masterplan markers,{' '}
              {success.connectivityDestinationsCount} connectivity pins,{' '}
              {success.documentsCount} private document(s), and {success.sourceReferencesCount}{' '}
              brochure source references.
            </span>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
            {success ? 'Close' : 'Cancel'}
          </Button>
          {!success ? (
            <Button
              variant="primary"
              size="sm"
              disabled={!manifest || missingFiles.length > 0 || busy}
              onClick={() => void handleRunImport()}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{busy ? 'Importing…' : 'Upload & Create Draft'}</span>
            </Button>
          ) : null}
        </div>
      </Surface>
    </div>
  );
}
