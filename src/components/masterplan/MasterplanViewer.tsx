import { useEffect, useMemo, useState } from 'react';
import { Download, Minus, Plus, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { getMarkerCategoryKey, getMarkerCategoryMeta } from '@/data/masterplan';
import type { MasterplanInteractiveConfig } from '@/types';
import { MasterplanCanvas } from './MasterplanCanvas';
import { MasterplanDetailPanel } from './MasterplanDetailPanel';

export interface MasterplanViewerProps {
  readonly config: MasterplanInteractiveConfig;
  readonly embedded?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

export function MasterplanViewer({ config, embedded = false }: MasterplanViewerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(
    config.markers[0]?.id ?? null,
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Build dynamic category entries including both predefined and custom categories.
  const categoryEntries = useMemo(() => {
    const map = new Map<string, { key: string; label: string; color: string; shortCode: string; count: number }>();
    for (const marker of config.markers) {
      const key = getMarkerCategoryKey(marker);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const meta = getMarkerCategoryMeta(key, marker.customCategoryLabel);
        map.set(key, {
          key,
          label: meta.label,
          color: meta.color,
          shortCode: meta.shortCode,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [config.markers]);

  const visibleMarkers = useMemo(
    () =>
      selectedCategory === 'all'
        ? config.markers
        : config.markers.filter((m) => getMarkerCategoryKey(m) === selectedCategory),
    [config.markers, selectedCategory],
  );

  const selectedMarker = useMemo(
    () => visibleMarkers.find((m) => m.id === selectedId) ?? null,
    [visibleMarkers, selectedId],
  );

  const hoveredMarker = useMemo(
    () => (hoveredId ? visibleMarkers.find((m) => m.id === hoveredId) ?? null : null),
    [visibleMarkers, hoveredId],
  );

  const activePopoverMarker = hoveredMarker ?? selectedMarker;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHoveredId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCategoryChange = (next: string) => {
    setSelectedCategory(next);
    setHoveredId(null);
    if (next !== 'all') {
      const stillVisible = config.markers.some(
        (m) => m.id === selectedId && getMarkerCategoryKey(m) === next,
      );
      if (!stillVisible) {
        const firstInCat = config.markers.find((m) => getMarkerCategoryKey(m) === next);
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

      {/* Category filter bar (supports predefined + custom categories) */}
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

        {categoryEntries.map((cat) => {
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryChange(cat.key)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-white/60"
                style={{ backgroundColor: cat.color }}
              />
              <span>
                {cat.label} ({cat.count})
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
            hoveredId={hoveredId}
            popoverMarker={activePopoverMarker}
            zoom={zoom}
            pan={pan}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            onZoomChange={setZoom}
            onPanChange={setPan}
            onSelectMarker={(id) => {
              setSelectedId(id);
              setHoveredId(null);
            }}
            onHoverMarker={setHoveredId}
            onClosePopover={() => {
              setHoveredId(null);
              setSelectedId(null);
            }}
          />

          {/* Compact category legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-sm border border-border bg-surface-muted/70 px-4 py-3 text-xs text-ink-secondary">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Legend
            </span>
            {categoryEntries.map((cat) => (
              <span key={cat.key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9px] font-semibold text-ink-inverse"
                  style={{ backgroundColor: cat.color }}
                >
                  {cat.shortCode}
                </span>
                <span>{cat.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4">
          <MasterplanDetailPanel
            marker={activePopoverMarker}
            totalMarkers={visibleMarkers.length}
            onClose={
              activePopoverMarker
                ? () => {
                    setHoveredId(null);
                    setSelectedId(null);
                  }
                : undefined
            }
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
