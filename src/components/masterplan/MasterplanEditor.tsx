import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Surface } from '@/components/ui/Surface';
import {
  MARKER_CATEGORIES,
  MARKER_CATEGORY_META,
  MARKER_STATUS_META,
} from '@/data/masterplan';
import { AdminCmsApi } from '@/lib/api/cmsClient';
import { formatBytes, validateCmsMediaFile } from '@/lib/cms';
import type {
  MarkerCategory,
  MarkerStatus,
  MasterplanInteractiveConfig,
  MasterplanMarker,
} from '@/types';
import { MasterplanCanvas } from './MasterplanCanvas';
import { MasterplanViewer } from './MasterplanViewer';

export interface MasterplanEditorProps {
  readonly initialConfig: MasterplanInteractiveConfig;
  readonly onConfigChange?: (config: MasterplanInteractiveConfig) => void;
  /** 'server' uploads masterplan artwork directly to Supabase Storage via signed URLs. */
  readonly persistenceMode?: 'local' | 'server';
  /** Optional handler to open the shared CMS Media Library picker modal. */
  readonly onPickExistingMedia?: () => void;
}

const VALID_STATUSES: readonly MarkerStatus[] = ['available', 'reserved', 'sold', 'planned', 'open'];
const ALLOWED_ARTWORK_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function validateImportedMarkers(raw: unknown): { markers?: MasterplanMarker[]; error?: string } {
  let candidate: unknown = raw;
  if (raw && typeof raw === 'object' && 'markers' in raw && Array.isArray((raw as { markers: unknown }).markers)) {
    candidate = (raw as { markers: unknown }).markers;
  }
  if (!Array.isArray(candidate)) {
    return { error: 'Expected a JSON array of markers or an object with a "markers" array.' };
  }

  const parsed: MasterplanMarker[] = [];
  for (let i = 0; i < candidate.length; i++) {
    const item = candidate[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') {
      return { error: `Marker at index ${i} must be an object.` };
    }
    const { id, code, title, category, description, status, x, y } = item;
    if (typeof id !== 'string' || !id.trim()) {
      return { error: `Marker ${i}: missing string "id".` };
    }
    if (typeof code !== 'string' || !code.trim()) {
      return { error: `Marker ${i}: missing string "code".` };
    }
    if (typeof title !== 'string' || !title.trim()) {
      return { error: `Marker ${i}: missing string "title".` };
    }
    if (typeof category !== 'string' || !MARKER_CATEGORIES.includes(category as MarkerCategory)) {
      return { error: `Marker ${i}: invalid "category" (${String(category)}).` };
    }
    if (typeof status !== 'string' || !VALID_STATUSES.includes(status as MarkerStatus)) {
      return { error: `Marker ${i}: invalid "status" (${String(status)}).` };
    }
    if (typeof x !== 'number' || Number.isNaN(x) || x < 0 || x > 1) {
      return { error: `Marker ${i}: "x" must be a normalized number between 0 and 1.` };
    }
    if (typeof y !== 'number' || Number.isNaN(y) || y < 0 || y > 1) {
      return { error: `Marker ${i}: "y" must be a normalized number between 0 and 1.` };
    }

    parsed.push({
      id: id.trim(),
      code: code.trim().slice(0, 6),
      title: title.trim(),
      category: category as MarkerCategory,
      description: typeof description === 'string' ? description : '',
      status: status as MarkerStatus,
      x: Math.round(x * 1000) / 1000,
      y: Math.round(y * 1000) / 1000,
      areaLabel: typeof item.areaLabel === 'string' ? item.areaLabel : undefined,
      phaseLabel: typeof item.phaseLabel === 'string' ? item.phaseLabel : undefined,
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
      imageAlt: typeof item.imageAlt === 'string' ? item.imageAlt : undefined,
    });
  }

  return { markers: parsed };
}

export function MasterplanEditor({
  initialConfig,
  onConfigChange,
  persistenceMode = 'local',
  onPickExistingMedia,
}: MasterplanEditorProps) {
  const [markers, setMarkers] = useState<readonly MasterplanMarker[]>(initialConfig.markers);
  const [artworkUrl, setArtworkUrl] = useState(initialConfig.imageUrl);
  const [artworkAlt, setArtworkAlt] = useState(initialConfig.imageAlt);
  const [artworkWidth, setArtworkWidth] = useState(initialConfig.imageWidth || 1200);
  const [artworkHeight, setArtworkHeight] = useState(initialConfig.imageHeight || 800);
  const [artworkMediaId, setArtworkMediaId] = useState<string | undefined>(initialConfig.imageMediaId);
  const [artworkFileName, setArtworkFileName] = useState<string | undefined>(initialConfig.imageFileName);

  const [selectedId, setSelectedId] = useState<string | null>(initialConfig.markers[0]?.id ?? null);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [addMode, setAddMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [showJsonBox, setShowJsonBox] = useState(false);
  const [jsonInput, setJsonInput] = useState('');

  const [uploadingArtwork, setUploadingArtwork] = useState(false);
  const [artworkError, setArtworkError] = useState<string | null>(null);
  const [pendingRetryFile, setPendingRetryFile] = useState<File | null>(null);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const artworkInputRef = useRef<HTMLInputElement>(null);
  const jsonFileInputRef = useRef<HTMLInputElement>(null);
  const localObjectUrlRef = useRef<string | null>(null);

  // Sync artwork if parent updates it externally (e.g., Media Library picker modal).
  useEffect(() => {
    setArtworkUrl(initialConfig.imageUrl);
    setArtworkAlt(initialConfig.imageAlt);
    setArtworkWidth(initialConfig.imageWidth || 1200);
    setArtworkHeight(initialConfig.imageHeight || 800);
    setArtworkMediaId(initialConfig.imageMediaId);
    setArtworkFileName(initialConfig.imageFileName);
  }, [
    initialConfig.imageUrl,
    initialConfig.imageAlt,
    initialConfig.imageWidth,
    initialConfig.imageHeight,
    initialConfig.imageMediaId,
    initialConfig.imageFileName,
  ]);

  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
      }
    };
  }, []);

  const liveConfig: MasterplanInteractiveConfig = {
    ...initialConfig,
    imageUrl: artworkUrl,
    imageAlt: artworkAlt,
    imageWidth: artworkWidth,
    imageHeight: artworkHeight,
    imageMediaId: artworkMediaId,
    imageFileName: artworkFileName,
    markers,
  };

  useEffect(() => {
    onConfigChange?.(liveConfig);
  }, [markers, artworkUrl, artworkAlt, artworkWidth, artworkHeight, artworkMediaId, artworkFileName]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedMarker = markers.find((m) => m.id === selectedId) ?? null;

  const updateMarker = (id: string, patch: Partial<MasterplanMarker>) => {
    setMarkers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const processArtworkUpload = async (file: File) => {
    setArtworkError(null);
    setFeedback(null);
    setPendingRetryFile(null);

    const checked = await validateCmsMediaFile(file);
    if (!checked.ok) {
      setArtworkError(checked.error);
      setFeedback({ kind: 'error', text: checked.error });
      return;
    }

    if (!ALLOWED_ARTWORK_MIMES.has(checked.mimeType)) {
      const msg = 'Unsupported masterplan artwork format. Upload a PNG, JPG/JPEG, or WebP image.';
      setArtworkError(msg);
      setFeedback({ kind: 'error', text: msg });
      return;
    }

    const measuredWidth = checked.width || 1200;
    const measuredHeight = checked.height || 800;

    if (persistenceMode === 'server') {
      setUploadingArtwork(true);
      const res = await AdminCmsApi.uploadMediaFile(checked.blob, {
        name: file.name,
        mimeType: checked.mimeType,
        folder: 'masterplans',
        alt: artworkAlt?.trim() || `${initialConfig.title} site layout`,
        width: measuredWidth,
        height: measuredHeight,
        isPrivate: false,
      });
      setUploadingArtwork(false);

      if (!res.ok) {
        setPendingRetryFile(file);
        setArtworkError(res.error);
        setFeedback({ kind: 'error', text: `Masterplan upload failed: ${res.error}` });
        return;
      }

      if (!res.item.publicUrl) {
        setPendingRetryFile(file);
        const msg = 'Storage did not return a public URL for the uploaded masterplan image.';
        setArtworkError(msg);
        setFeedback({ kind: 'error', text: msg });
        return;
      }

      setArtworkUrl(res.item.publicUrl);
      setArtworkWidth(res.item.width || measuredWidth);
      setArtworkHeight(res.item.height || measuredHeight);
      setArtworkAlt(res.item.alt || `${initialConfig.title} site layout`);
      setArtworkMediaId(res.item.id);
      setArtworkFileName(res.item.name);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setFeedback({
        kind: 'success',
        text: `Uploaded "${res.item.name}" (${formatBytes(res.item.sizeBytes)}, ${res.item.width || measuredWidth}×${res.item.height || measuredHeight} px). Click "Save Draft" to persist the project reference. Existing ${markers.length} marker${markers.length === 1 ? '' : 's'} preserved.`,
      });
      return;
    }

    // Local prototype mode (dev-only standalone route)
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    const objUrl = URL.createObjectURL(checked.blob);
    localObjectUrlRef.current = objUrl;
    setArtworkUrl(objUrl);
    setArtworkWidth(measuredWidth);
    setArtworkHeight(measuredHeight);
    setArtworkFileName(file.name);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFeedback({
      kind: 'success',
      text: `Loaded local artwork "${file.name}" (${measuredWidth}×${measuredHeight} px). Existing ${markers.length} marker${markers.length === 1 ? '' : 's'} preserved.`,
    });
  };

  const handleArtworkFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void processArtworkUpload(file);
  };

  const handleRemoveArtwork = () => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setArtworkUrl('');
    setArtworkMediaId(undefined);
    setArtworkFileName(undefined);
    setArtworkError(null);
    setPendingRetryFile(null);
    setAddMode(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFeedback({
      kind: 'success',
      text: `Masterplan artwork removed. Existing ${markers.length} marker${markers.length === 1 ? '' : 's'} preserved until you upload replacement artwork.`,
    });
  };

  const handleAddMarkerAt = (coords: { x: number; y: number }) => {
    const nextNum = markers.length + 1;
    const newMarker: MasterplanMarker = {
      id: `m-${Date.now().toString(36)}`,
      code: `M${nextNum}`,
      title: `New Marker ${nextNum}`,
      category: 'amenities',
      status: 'planned',
      description: 'Edit description, category, and status in the inspector panel.',
      x: coords.x,
      y: coords.y,
    };
    setMarkers((prev) => [...prev, newMarker]);
    setSelectedId(newMarker.id);
    setAddMode(false);
    setFeedback({ kind: 'success', text: `Placed ${newMarker.code} at (${coords.x.toFixed(3)}, ${coords.y.toFixed(3)}).` });
  };

  const handleDeleteSelected = () => {
    if (!selectedMarker) return;
    setMarkers((prev) => prev.filter((m) => m.id !== selectedMarker.id));
    setSelectedId(null);
    setFeedback({ kind: 'success', text: `Removed marker ${selectedMarker.code}.` });
  };

  const handleExportJson = () => {
    const payload = {
      projectId: initialConfig.projectId,
      masterplanId: initialConfig.id,
      exportedAt: new Date().toISOString(),
      markers,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${initialConfig.id}-markers.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'success', text: `Exported ${markers.length} markers to JSON.` });
  };

  const applyImportedJson = (text: string) => {
    try {
      const parsed = JSON.parse(text);
      const result = validateImportedMarkers(parsed);
      if (result.error || !result.markers) {
        setFeedback({ kind: 'error', text: result.error ?? 'Invalid JSON marker schema.' });
        return;
      }
      setMarkers(result.markers);
      setSelectedId(result.markers[0]?.id ?? null);
      setShowJsonBox(false);
      setJsonInput('');
      setFeedback({ kind: 'success', text: `Imported ${result.markers.length} markers cleanly.` });
    } catch {
      setFeedback({ kind: 'error', text: 'Could not parse JSON. Check syntax and try again.' });
    }
  };

  const handleFileImport = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyImportedJson(reader.result);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleResetDefaults = () => {
    setMarkers(initialConfig.markers);
    setSelectedId(initialConfig.markers[0]?.id ?? null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setAddMode(false);
    setFeedback({ kind: 'success', text: 'Reset markers to last saved project state (artwork preserved).' });
  };

  const hasArtwork = Boolean(artworkUrl && artworkUrl.trim());
  const inputClass =
    'mt-1.5 block w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-accent/25';

  return (
    <div className="space-y-5">
      {/* Hidden image upload input (PNG, JPG/JPEG, WebP only) */}
      <input
        ref={artworkInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        onChange={handleArtworkFileChange}
        className="hidden"
      />

      {/* Dedicated Masterplan Artwork Management Panel */}
      <Surface variant="elevated" className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-surface-muted text-accent">
              {uploadingArtwork ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <ImageIcon className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-medium text-ink">
                  Masterplan Artwork
                </h2>
                <Badge tone={hasArtwork ? 'available' : 'neutral'}>
                  {hasArtwork ? 'Artwork Attached' : 'No Artwork'}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {hasArtwork
                  ? `${artworkFileName || 'Uploaded site layout'} · ${artworkWidth}×${artworkHeight} px · PNG, JPG/JPEG, or WebP`
                  : 'Upload the project site layout or masterplan image (PNG, JPG/JPEG, or WebP, max 5 MB). Marker JSON below is optional.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={uploadingArtwork}
              onClick={() => artworkInputRef.current?.click()}
            >
              {uploadingArtwork ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {uploadingArtwork
                  ? 'Uploading…'
                  : hasArtwork
                    ? 'Replace Artwork'
                    : 'Upload Masterplan Image'}
              </span>
            </Button>

            {onPickExistingMedia ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={uploadingArtwork}
                onClick={onPickExistingMedia}
              >
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose Existing Media</span>
              </Button>
            ) : null}

            {hasArtwork ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewModalOpen(true)}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preview Artwork</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-status-sold hover:bg-status-sold-bg"
                  disabled={uploadingArtwork}
                  onClick={handleRemoveArtwork}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove Artwork</span>
                </Button>
              </>
            ) : null}
          </div>
        </div>

        {artworkError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-status-sold/35 bg-status-sold-bg px-4 py-2.5 text-xs text-status-sold"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{artworkError}</span>
            </div>
            {pendingRetryFile ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={uploadingArtwork}
                onClick={() => void processArtworkUpload(pendingRetryFile)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry Upload</span>
              </Button>
            ) : null}
          </div>
        ) : null}
      </Surface>

      {/* Marker Editing & Optional Marker JSON Toolbar */}
      <Surface variant="elevated" className="flex flex-col gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-sm border border-border-strong bg-surface-muted p-0.5">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xs px-3 text-xs font-medium uppercase tracking-[0.08em] transition-colors ${
                mode === 'edit' ? 'bg-brand text-ink-inverse' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAddMode(false);
                setMode('preview');
              }}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xs px-3 text-xs font-medium uppercase tracking-[0.08em] transition-colors ${
                mode === 'preview' ? 'bg-brand text-ink-inverse' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview</span>
            </button>
          </div>

          {mode === 'edit' ? (
            <Button
              variant={addMode ? 'primary' : 'secondary'}
              size="sm"
              disabled={!hasArtwork}
              onClick={() => setAddMode((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{addMode ? 'Cancel Placement' : 'Add Marker'}</span>
            </Button>
          ) : null}

          <Badge tone="neutral">{markers.length} Markers</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Optional Marker Data:
          </span>
          <input
            ref={jsonFileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />
          <Button variant="secondary" size="sm" onClick={() => jsonFileInputRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import Markers JSON</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowJsonBox((v) => !v)}>
            <span>Paste Markers JSON</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Markers JSON</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleResetDefaults} aria-label="Reset markers">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Markers</span>
          </Button>
        </div>
      </Surface>

      {feedback ? (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-sm border px-4 py-2.5 text-xs ${
            feedback.kind === 'error'
              ? 'border-status-sold/30 bg-status-sold-bg text-status-sold'
              : 'border-status-available/30 bg-status-available-bg text-status-available'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {showJsonBox ? (
        <Surface variant="default" className="space-y-3">
          <label htmlFor="editor-json-import" className="block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
            Paste Markers JSON (Array or {'{ "markers": [...] }'})
          </label>
          <textarea
            id="editor-json-import"
            rows={5}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder='{"markers": [{"id":"m1","code":"C1","title":"Clubhouse","category":"clubhouse","status":"open","description":"...","x":0.5,"y":0.5}]}'
            className="block w-full rounded-sm border border-border-strong bg-surface p-3 font-mono text-xs text-ink focus:border-brand focus:outline-none"
          />
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={() => applyImportedJson(jsonInput)}>
              Apply Markers JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setShowJsonBox(false)}>
              Cancel
            </Button>
          </div>
        </Surface>
      ) : null}

      {mode === 'preview' ? (
        <Surface variant="default" className="p-5 sm:p-8">
          <MasterplanViewer config={liveConfig} embedded />
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span className="font-mono uppercase tracking-[0.1em]">
                {hasArtwork
                  ? 'Drag any SVG marker directly to reposition'
                  : 'Upload masterplan artwork to place or drag markers'}
              </span>
              <div className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface px-1 py-0.5">
                <button
                  type="button"
                  disabled={!hasArtwork}
                  onClick={() =>
                    setZoom((z) => {
                      const n = Math.max(1, Math.round((z - 0.35) * 100) / 100);
                      if (n === 1) setPan({ x: 0, y: 0 });
                      return n;
                    })
                  }
                  aria-label="Zoom out editor"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-xs text-ink hover:bg-surface-muted disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[2.75rem] text-center font-mono text-[11px] text-ink">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  disabled={!hasArtwork}
                  onClick={() => setZoom((z) => Math.min(3.5, Math.round((z + 0.35) * 100) / 100))}
                  aria-label="Zoom in editor"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-xs text-ink hover:bg-surface-muted disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <MasterplanCanvas
              imageUrl={artworkUrl}
              imageAlt={artworkAlt}
              imageWidth={artworkWidth}
              imageHeight={artworkHeight}
              markers={markers}
              selectedId={selectedId}
              zoom={zoom}
              pan={pan}
              onZoomChange={setZoom}
              onPanChange={setPan}
              onSelectMarker={setSelectedId}
              editable
              addMode={addMode}
              onAddAt={handleAddMarkerAt}
              onMoveMarker={(id, coords) => updateMarker(id, coords)}
              onRequestUpload={() => artworkInputRef.current?.click()}
              onRequestPickMedia={onPickExistingMedia}
            />
          </div>

          {/* Inspector panel */}
          <Surface variant="elevated" className="lg:col-span-4">
            {selectedMarker ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <span
                    className="inline-flex items-center rounded-sm px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-inverse"
                    style={{ backgroundColor: MARKER_CATEGORY_META[selectedMarker.category].color }}
                  >
                    Editing {selectedMarker.code}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDeleteSelected}
                    className="text-status-sold hover:bg-status-sold-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="m-code" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      Code
                    </label>
                    <input
                      id="m-code"
                      value={selectedMarker.code}
                      maxLength={6}
                      onChange={(e) => updateMarker(selectedMarker.id, { code: e.target.value })}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="m-title" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      Title
                    </label>
                    <input
                      id="m-title"
                      value={selectedMarker.title}
                      onChange={(e) => updateMarker(selectedMarker.id, { title: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="m-category" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      Category
                    </label>
                    <select
                      id="m-category"
                      value={selectedMarker.category}
                      onChange={(e) =>
                        updateMarker(selectedMarker.id, {
                          category: e.target.value as MarkerCategory,
                        })
                      }
                      className={inputClass}
                    >
                      {MARKER_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {MARKER_CATEGORY_META[cat].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="m-status" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      Status
                    </label>
                    <select
                      id="m-status"
                      value={selectedMarker.status}
                      onChange={(e) =>
                        updateMarker(selectedMarker.id, {
                          status: e.target.value as MarkerStatus,
                        })
                      }
                      className={inputClass}
                    >
                      {VALID_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {MARKER_STATUS_META[status].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="m-desc" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Description
                  </label>
                  <textarea
                    id="m-desc"
                    rows={3}
                    value={selectedMarker.description}
                    onChange={(e) =>
                      updateMarker(selectedMarker.id, { description: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="m-area" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      Area Label
                    </label>
                    <input
                      id="m-area"
                      value={selectedMarker.areaLabel ?? ''}
                      onChange={(e) =>
                        updateMarker(selectedMarker.id, {
                          areaLabel: e.target.value || undefined,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="m-phase" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                      Phase / Zone
                    </label>
                    <input
                      id="m-phase"
                      value={selectedMarker.phaseLabel ?? ''}
                      onChange={(e) =>
                        updateMarker(selectedMarker.id, {
                          phaseLabel: e.target.value || undefined,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="m-img" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Optional Image URL
                  </label>
                  <input
                    id="m-img"
                    value={selectedMarker.imageUrl ?? ''}
                    onChange={(e) =>
                      updateMarker(selectedMarker.id, {
                        imageUrl: e.target.value || undefined,
                      })
                    }
                    placeholder="https://..."
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
                  <div>
                    <label htmlFor="m-x" className="block font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      Normalized X (0–1)
                    </label>
                    <input
                      id="m-x"
                      type="number"
                      step={0.005}
                      min={0}
                      max={1}
                      value={selectedMarker.x}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          updateMarker(selectedMarker.id, { x: Math.min(1, Math.max(0, val)) });
                        }
                      }}
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                  <div>
                    <label htmlFor="m-y" className="block font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      Normalized Y (0–1)
                    </label>
                    <input
                      id="m-y"
                      type="number"
                      step={0.005}
                      min={0}
                      max={1}
                      value={selectedMarker.y}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          updateMarker(selectedMarker.id, { y: Math.min(1, Math.max(0, val)) });
                        }
                      }}
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="font-display text-2xl text-ink">No marker selected</p>
                <p className="mt-2 text-sm text-ink-secondary">
                  {hasArtwork
                    ? <>Select a pin on the plan or enable <strong>Add Marker</strong> to place a new one.</>
                    : 'Upload masterplan artwork above to start placing and editing markers.'}
                </p>
              </div>
            )}
          </Surface>
        </div>
      )}

      {/* Fullscreen Artwork Preview Modal */}
      {previewModalOpen && hasArtwork ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Masterplan artwork preview"
          onClick={() => setPreviewModalOpen(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface-deep/90 p-4 backdrop-blur-xs sm:p-8"
        >
          <div className="flex w-full max-w-6xl items-center justify-between gap-4 pb-3 text-ink-inverse">
            <span className="font-mono text-xs uppercase tracking-[0.1em]">
              {artworkFileName || artworkAlt} · {artworkWidth}×{artworkHeight} px
            </span>
            <Button variant="secondary" size="sm" onClick={() => setPreviewModalOpen(false)}>
              Close
            </Button>
          </div>
          <img
            src={artworkUrl}
            alt={artworkAlt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82svh] w-auto max-w-full rounded-sm bg-canvas object-contain shadow-md"
          />
        </div>
      ) : null}
    </div>
  );
}
