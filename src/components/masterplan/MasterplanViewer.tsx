import { useMemo, useState } from 'react';
import { Download, Minus, Plus, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { MARKER_CATEGORIES, MARKER_CATEGORY_META } from '@/data/masterplan';
import type { MarkerCategory, MasterplanInteractiveConfig } from '@/types';
import { MasterplanCanvas } from './MasterplanCanvas';
import { MasterplanDetailPanel } from './MasterplanDetailPanel';

export interface MasterplanViewerProps {
  readonly config: MasterplanInteractiveConfig;
  readonly embedded?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

export function MasterplanViewer({ config, embedded = false }: MasterplanViewerProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | MarkerCategory>('all');
  const [selectedId, setSelectedId] = useState<string | null>(
    config.markers[0]?.id ?? null,
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const categoryCounts = useMemo(() => {
    const counts = new Map<MarkerCategory, number>();
    MARKER_CATEGORIES.forEach((cat) => counts.set(cat, 0));
    config.markers.forEach((m) => counts.set(m.category, (counts.get(m.category) ?? 0) + 1));
    return counts;
  }, [config.markers]);

  const presentCategories = useMemo(
    () => MARKER_CATEGORIES.filter((cat) => (categoryCounts.get(cat) ?? 0) > 0),
    [categoryCounts],
  );

  const visibleMarkers = useMemo(
    () =>
      selectedCategory === 'all'
        ? config.markers
        : config.markers.filter((m) => m.category === selectedCategory),
    [config.markers, selectedCategory],
  );

  const selectedMarker = useMemo(
    () => visibleMarkers.find((m) => m.id === selectedId) ?? null,
    [visibleMarkers, selectedId],
  );

  const handleCategoryChange = (next: 'all' | MarkerCategory) => {
    setSelectedCategory(next);
    if (next !== 'all') {
      const stillVisible = config.markers.some((m) => m.id === selectedId && m.category === next);
      if (!stillVisible) {
        const firstInCat = config.markers.find((m) => m.category === next);
        setSelectedId(firstInCat?.id ?? null);
      }
    }
  };

  const handleZoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + 0.4) * 100) / 100));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(MIN_ZOOM, Math.round((z - 0.4) * 100) / 100);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const body = (
    <>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Interactive Masterplan
            </p>
            {config.isDemoData ? <Badge tone="neutral">Illustrative Layout</Badge> : null}
          </div>
          <h2 className="mt-3 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
            {config.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink-secondary">{config.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Zoom controls */}
          <div
            role="group"
            aria-label="Masterplan zoom controls"
            className="inline-flex items-center rounded-sm border border-border-strong bg-surface p-0.5"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xs text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[3.25rem] text-center font-mono text-xs font-medium text-ink">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xs text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
              aria-label="Reset view"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xs border-l border-border px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>

          {config.downloadUrl ? (
            <a
              href={config.downloadUrl}
              download={config.downloadFileName ?? true}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-brand px-4 text-xs font-medium uppercase tracking-[0.12em] text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{config.downloadLabel ?? 'Download Plan'}</span>
            </a>
          ) : null}
        </div>
      </div>

      {/* Category filter bar */}
      <div
        role="tablist"
        aria-label="Filter masterplan markers by category"
        className="mt-8 flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => handleCategoryChange('all')}
          className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
            selectedCategory === 'all'
              ? 'border-brand bg-brand text-ink-inverse'
              : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          All ({config.markers.length})
        </button>

        {presentCategories.map((cat) => {
          const meta = MARKER_CATEGORY_META[cat];
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryChange(cat)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-white/60"
                style={{ backgroundColor: meta.color }}
              />
              <span>
                {meta.label} ({categoryCounts.get(cat) ?? 0})
              </span>
            </button>
          );
        })}
      </div>

      {/* Viewer + Detail side panel */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MasterplanCanvas
            imageUrl={config.imageUrl}
            imageAlt={config.imageAlt}
            imageWidth={config.imageWidth}
            imageHeight={config.imageHeight}
            markers={visibleMarkers}
            selectedId={selectedId}
            zoom={zoom}
            pan={pan}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            onZoomChange={setZoom}
            onPanChange={setPan}
            onSelectMarker={setSelectedId}
          />

          {/* Compact category legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-sm border border-border bg-surface-muted/70 px-4 py-3 text-xs text-ink-secondary">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Legend
            </span>
            {presentCategories.map((cat) => {
              const meta = MARKER_CATEGORY_META[cat];
              return (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9px] font-semibold text-ink-inverse"
                    style={{ backgroundColor: meta.color }}
                  >
                    {meta.shortCode}
                  </span>
                  <span>{meta.label}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4">
          <MasterplanDetailPanel
            marker={selectedMarker}
            totalMarkers={visibleMarkers.length}
            onClose={selectedMarker ? () => setSelectedId(null) : undefined}
          />
        </div>
      </div>

      {config.notes && config.notes.length > 0 ? (
        <ul className="mt-5 flex flex-col gap-1.5 text-ink-muted sm:flex-row sm:flex-wrap sm:gap-x-6">
          {config.notes.map((note, idx) => (
            <li key={idx} className="font-mono text-[11px]">
              • {note}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );

  if (embedded) return body;

  return (
    <Section id="masterplan" tone="canvas" spacing="spacious" className="scroll-mt-16">
      <Container>{body}</Container>
    </Section>
  );
}
