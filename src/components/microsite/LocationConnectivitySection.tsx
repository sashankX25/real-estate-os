import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Navigation,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import {
  ConnectivitySvgMap,
  LANDMARK_ICON_MAP,
  useConnectivityTour,
} from '@/components/location';
import { Container } from '@/components/ui/Container';
import {
  LANDMARK_CATEGORY_META,
  LANDMARK_CATEGORY_ORDER,
  SCHEMATIC_VIEWBOX,
  studioDocumentToLandmarks,
  studioDocumentToMapConfig,
  SYLVAN_GROVE_STUDIO_DOCUMENT,
} from '@/data/connectivity';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { buildDefaultConnectivityDocForProject, useCmsVersion } from '@/lib/cms';
import { hydrateArtworkFromStorage, loadStudioDocumentLocal } from '@/lib/connectivity';
import { MOTION_EASE } from '@/lib/motion';
import type {
  ConnectivityArtwork,
  ConnectivityMapConfig,
  ConnectivityStudioDocument,
  LandmarkCategory,
  LocationLandmark,
  ProjectLocationInfo,
} from '@/types';

export interface LocationConnectivitySectionProps {
  readonly location: ProjectLocationInfo;
  readonly projectId?: string;
  readonly projectName?: string;
  readonly isDemoData?: boolean;
  /** Published or draft-preview ConnectivityStudioDocument loaded from shared Supabase DB. */
  readonly publishedConnectivity?: ConnectivityStudioDocument | null;
}

const SHORT_CATEGORY_LABELS: Partial<Record<LandmarkCategory, string>> = {
  connectivity: 'Connectivity',
  employment: 'Business',
  education: 'Education',
  healthcare: 'Healthcare',
  retail: 'Retail',
  recreation: 'Lifestyle',
  'growth-driver': 'Growth',
};

function getShortLabel(cat: LandmarkCategory): string {
  return SHORT_CATEGORY_LABELS[cat] ?? LANDMARK_CATEGORY_META[cat].label;
}

export function LocationConnectivitySection({
  location,
  projectId,
  projectName = 'Project Site',
  isDemoData = true,
  publishedConnectivity,
}: LocationConnectivitySectionProps) {
  const reducedMotion = useReducedMotion();
  const cmsVersion = useCmsVersion();
  const compositionRef = useRef<HTMLDivElement>(null);

  const fallbackStudioDoc = useMemo(() => {
    if (!projectId) return SYLVAN_GROVE_STUDIO_DOCUMENT;
    return buildDefaultConnectivityDocForProject({ id: projectId, name: projectName, isDemoData });
  }, [projectId, projectName, isDemoData]);

  // Prefer shared-database connectivity document whenever provided (never mix stale localStorage over server truth).
  const hasServerDoc = publishedConnectivity !== undefined;
  const studioOverride = useMemo(() => {
    if (hasServerDoc) {
      return publishedConnectivity;
    }
    void cmsVersion;
    if (!projectId) return null;
    if (projectId === SYLVAN_GROVE_STUDIO_DOCUMENT.artwork.projectId) {
      return loadStudioDocumentLocal(projectId, SYLVAN_GROVE_STUDIO_DOCUMENT);
    }
    const loaded = loadStudioDocumentLocal(projectId, fallbackStudioDoc);
    const hasSaved =
      typeof window !== 'undefined' &&
      Boolean(
        window.localStorage.getItem(`reos.connectivity.v1.${projectId}.artwork`) ||
          window.localStorage.getItem(`reos.connectivity.v1.${projectId}.destinations`) ||
          window.localStorage.getItem(`reos.connectivity.v1.${projectId}.routes`),
      );
    return hasSaved ? loaded : null;
  }, [hasServerDoc, publishedConnectivity, projectId, fallbackStudioDoc, cmsVersion]);

  const [hydratedArtwork, setHydratedArtwork] = useState<ConnectivityArtwork | null>(null);
  const [missingArtworkBlob, setMissingArtworkBlob] = useState(false);

  useEffect(() => {
    if (!studioOverride) {
      setHydratedArtwork(null);
      setMissingArtworkBlob(false);
      return;
    }
    const baseArt = studioOverride.artwork;
    const needsHydration =
      !hasServerDoc &&
      (Boolean(baseArt.artworkBlobKey) ||
        Boolean(baseArt.imageUrl && baseArt.imageUrl.startsWith('data:image/')));
    if (!needsHydration) {
      setHydratedArtwork(baseArt);
      setMissingArtworkBlob(false);
      return;
    }

    let cancelled = false;
    let activeUrl: string | null = null;
    void hydrateArtworkFromStorage(baseArt, fallbackStudioDoc.artwork).then((res) => {
      if (cancelled) {
        if (res.objectUrl) URL.revokeObjectURL(res.objectUrl);
        return;
      }
      activeUrl = res.objectUrl;
      setHydratedArtwork(res.artwork);
      setMissingArtworkBlob(res.missingBlob);
    });

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [studioOverride, hasServerDoc, fallbackStudioDoc.artwork]);

  const effectiveLandmarks = useMemo<readonly LocationLandmark[]>(() => {
    if (studioOverride) return studioDocumentToLandmarks(studioOverride);
    return location.landmarks.filter((lm) => lm.pinType !== 'site_location');
  }, [studioOverride, location.landmarks]);

  const mapConfig = useMemo<ConnectivityMapConfig>(() => {
    if (studioOverride) {
      const matchedHydrated =
        hydratedArtwork && hydratedArtwork.projectId === studioOverride.artwork.projectId
          ? hydratedArtwork
          : studioOverride.artwork;
      return studioDocumentToMapConfig({
        ...studioOverride,
        artwork: matchedHydrated,
      });
    }
    if (location.connectivityMap) return location.connectivityMap;
    return {
      viewBoxWidth: SCHEMATIC_VIEWBOX.width,
      viewBoxHeight: SCHEMATIC_VIEWBOX.height,
      projectLabel: isDemoData ? `${projectName} (Demo)` : projectName,
      projectPoint: { x: 0.46, y: 0.52 },
      primaryCorridorLabel: 'Primary Highway (Demo)',
      secondaryCorridorLabel: 'Arterial Road (Demo)',
      ringRoadLabel: 'Ring Corridor (Demo)',
      showRegionalInset: true,
      isDemoData,
    };
  }, [studioOverride, hydratedArtwork, location.connectivityMap, projectName, isDemoData]);

  // ONE shared state controller driving map, category rail, destination explorer, route, autoplay & hover preview.
  const tour = useConnectivityTour({
    landmarks: effectiveLandmarks,
    intervalMs: 4500,
    reducedMotion,
    containerRef: compositionRef,
  });

  const [fullscreen, setFullscreen] = useState(false);
  const [explorerCollapsed, setExplorerCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(true);

  useEffect(() => {
    if (!fullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  // Group landmarks dynamically from actual project data (zero hardcoded categories/destinations).
  const categoryGroups = useMemo(() => {
    const grouped = new Map<LandmarkCategory, LocationLandmark[]>();
    for (const lm of tour.tourSequence) {
      const list = grouped.get(lm.category) ?? [];
      list.push(lm);
      grouped.set(lm.category, list);
    }
    const ordered: Array<{ category: LandmarkCategory; items: LocationLandmark[] }> = [];
    for (const cat of LANDMARK_CATEGORY_ORDER) {
      const items = grouped.get(cat);
      if (items && items.length > 0) {
        ordered.push({ category: cat, items });
        grouped.delete(cat);
      }
    }
    for (const [cat, items] of grouped.entries()) {
      if (items.length > 0) ordered.push({ category: cat, items });
    }
    return ordered;
  }, [tour.tourSequence]);

  const activeLandmarkId =
    tour.hoveredLandmarkId ??
    tour.lockedLandmarkId ??
    tour.tourSequence[tour.tourIndex]?.id ??
    null;

  const selectedBaseLandmarkId =
    tour.lockedLandmarkId ?? tour.tourSequence[tour.tourIndex]?.id ?? null;

  const activeCategory: LandmarkCategory | null =
    tour.expandedCategory ??
    tour.activeLandmark?.category ??
    categoryGroups[0]?.category ??
    null;

  const activeGroup =
    categoryGroups.find((g) => g.category === activeCategory) ?? categoryGroups[0] ?? null;

  // "At a Glance" highlights derived strictly from actual project destination data.
  const atAGlanceItems = useMemo(() => {
    const withMetric = tour.tourSequence.filter(
      (lm) => typeof lm.driveTimeMinutes === 'number' || typeof lm.distanceKm === 'number',
    );
    const connectivityFirst = withMetric.filter((lm) => lm.category === 'connectivity');
    const others = withMetric.filter((lm) => lm.category !== 'connectivity');
    return [...connectivityFirst, ...others].slice(0, 4);
  }, [tour.tourSequence]);

  const handleSelectCategory = (cat: LandmarkCategory) => {
    const group = categoryGroups.find((g) => g.category === cat);
    if (!group || group.items.length === 0) return;
    if (explorerCollapsed) setExplorerCollapsed(false);
    // Select first landmark in the chosen category to synchronize rail, explorer, route, and map.
    tour.selectLandmark(group.items[0]);
  };

  return (
    <section
      id="location"
      className="relative scroll-mt-16 border-t border-[#E6DFD1] bg-[#FAF8F4] py-20 sm:py-24 lg:py-28"
      aria-label="Location and connectivity"
    >
      <Container width="full">
        {/* A. Spacious Editorial Header — zero oversized boxed card */}
        <div className="mx-auto max-w-[1380px]">
          <div className="flex flex-col gap-5 pb-10 lg:flex-row lg:items-end lg:justify-between lg:pb-12">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="h-px w-8 bg-[#7B5822]" aria-hidden="true" />
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#7B5822]">
                  Connectivity
                </p>
                {mapConfig.isDemoData ? (
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
                    · Illustrative Demo Data
                  </span>
                ) : null}
              </div>
              <h2 className="mt-4 font-display text-[38px] font-medium leading-[1.06] tracking-[-0.02em] text-[#1A3128] sm:text-[48px] lg:text-[52px]">
                A Strategically Connected Address
              </h2>
              <p className="mt-3.5 max-w-xl text-[15px] leading-[1.7] text-ink-secondary">
                {location.corridorSummary}
              </p>
            </div>

            {location.addressLine ? (
              <p className="inline-flex max-w-xs items-start gap-2 border-l border-[#7B5822]/40 pl-3.5 font-mono text-[10.5px] leading-relaxed text-ink-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7B5822]" aria-hidden="true" />
                <span>{location.addressLine}</span>
              </p>
            ) : null}
          </div>

          <div className="h-px w-full bg-[#E2DACB]" aria-hidden="true" />

          {/* Mobile Horizontal Category Chips (< lg) */}
          <div
            role="tablist"
            aria-label="Connectivity categories"
            className="flex gap-4 overflow-x-auto border-b border-[#E2DACB] py-3 lg:hidden"
          >
            {categoryGroups.map(({ category, items }) => {
              const meta = LANDMARK_CATEGORY_META[category];
              const Icon = LANDMARK_ICON_MAP[meta.defaultIcon];
              const isSelected = activeGroup?.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    handleSelectCategory(category);
                    setMobileDrawerOpen(true);
                  }}
                  className={`relative flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap pb-2 pt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] transition-colors ${
                    isSelected
                      ? 'font-semibold text-[#1A3128]'
                      : 'text-ink-muted hover:text-[#1A3128]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${isSelected ? 'text-[#7B5822]' : 'text-ink-muted'}`}
                    aria-hidden="true"
                  />
                  <span>{getShortLabel(category)}</span>
                  <span className="text-[9.5px] opacity-65">({items.length})</span>
                  {isSelected ? (
                    <span
                      className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#7B5822]"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* B. Three-Zone Editorial Layout */}
          <div
            ref={compositionRef}
            className={`mt-6 grid grid-cols-1 gap-6 lg:mt-8 lg:items-start lg:gap-7 ${
              explorerCollapsed
                ? 'lg:grid-cols-[120px_minmax(0,1fr)_auto]'
                : 'lg:grid-cols-[120px_minmax(0,1fr)_310px] xl:grid-cols-[128px_minmax(0,1fr)_330px]'
            }`}
          >
            {/* Zone 1 — Slim Vertical Category Navigator (desktop lg+) */}
            <nav
              aria-label="Connectivity destination categories"
              className="hidden flex-col gap-1 lg:flex lg:border-r lg:border-[#E2DACB] lg:pr-4"
            >
              {categoryGroups.map(({ category, items }) => {
                const meta = LANDMARK_CATEGORY_META[category];
                const Icon = LANDMARK_ICON_MAP[meta.defaultIcon];
                const isSelected = activeGroup?.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleSelectCategory(category)}
                    aria-pressed={isSelected}
                    aria-label={`${meta.label} (${items.length} destinations)`}
                    className={`group relative flex w-full cursor-pointer flex-col items-start gap-1 py-3.5 pl-3 pr-2 text-left transition-colors ${
                      isSelected
                        ? 'text-[#1A3128]'
                        : 'text-ink-muted hover:text-[#1A3128]'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="connectivity-cat-indicator"
                        transition={{ duration: 0.28, ease: MOTION_EASE.editorial }}
                        className="absolute inset-y-2 left-0 w-[2px] bg-[#7B5822]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        className={`h-4 w-4 transition-colors ${
                          isSelected
                            ? 'text-[#1A3128]'
                            : 'text-ink-muted group-hover:text-[#7B5822]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-[9.5px] tabular-nums opacity-65">
                        {String(items.length).padStart(2, '0')}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[10px] uppercase tracking-[0.09em] ${
                        isSelected ? 'font-semibold' : 'font-normal'
                      }`}
                    >
                      {getShortLabel(category)}
                    </span>
                    <span
                      className={`h-px w-full transition-colors ${
                        isSelected ? 'bg-[#7B5822]/45' : 'bg-[#EAE3D5]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </nav>

            {/* Zone 2 — Immersive Map (Primary Visual Focus) */}
            <div className="min-w-0">
              <ConnectivitySvgMap
                variant="editorial"
                hideDock={!explorerCollapsed}
                mapConfig={mapConfig}
                landmarks={tour.tourSequence}
                selectedLandmarkId={selectedBaseLandmarkId}
                hoveredLandmarkId={tour.hoveredLandmarkId}
                selectionMode={tour.mode}
                onSelectLandmark={tour.selectLandmark}
                onHoverLandmark={tour.hoverLandmark}
                onUnlockAndResume={tour.clearLockAndResume}
                onToggleFullscreen={() => setFullscreen(true)}
                isDemoData={mapConfig.isDemoData}
              />
              {missingArtworkBlob ? (
                <p
                  role="alert"
                  className="mt-2.5 rounded-sm border border-[#C47958]/40 bg-[#F8EFEA] px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[#5C301E]"
                >
                  Custom map artwork was not found in this browser&apos;s IndexedDB storage. Showing
                  the fallback schematic at saved dimensions ({mapConfig.viewBoxWidth}×
                  {mapConfig.viewBoxHeight} px) so route coordinates stay aligned — re-upload or
                  import JSON in Admin Connectivity Studio to restore the image.
                </p>
              ) : null}
              <p className="mt-2.5 font-mono text-[10px] leading-relaxed text-ink-muted">
                All routes originate from <strong className="font-semibold text-ink">{mapConfig.projectLabel}</strong>{' '}
                (primary site marker). Route curves reflect saved custom geometry; distances and
                travel times are admin-entered values from the project site, never computed from SVG
                geometry.
              </p>
            </div>

            {/* Zone 3 — Desktop Destination Explorer (borderless, collapsible) */}
            <aside className="hidden lg:block" aria-label="Destination explorer">
              {explorerCollapsed ? (
                <button
                  type="button"
                  onClick={() => setExplorerCollapsed(false)}
                  aria-label="Expand destination explorer"
                  className="flex h-full min-h-[180px] cursor-pointer flex-col items-center gap-3 border-l border-[#E2DACB] px-3 py-4 text-[#1A3128] transition-colors hover:bg-[#F2EFE8] hover:text-[#7B5822]"
                >
                  <PanelRightOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span
                    className="font-mono text-[10px] font-medium uppercase tracking-[0.16em]"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    Explore Destinations
                  </span>
                </button>
              ) : (
                <div className="border-l border-[#E2DACB] pl-6">
                  {/* Explorer header + Collapse toggle */}
                  <div className="flex items-start justify-between gap-2 pb-4">
                    <div className="min-w-0">
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#7B5822]">
                        {activeGroup
                          ? `${String(activeGroup.items.length).padStart(2, '0')} ${
                              activeGroup.items.length === 1 ? 'Place' : 'Places'
                            }`
                          : 'Directory'}{' '}
                        · Excl. Site Pin
                      </p>
                      <h3 className="mt-1 font-display text-[26px] font-medium leading-tight text-[#1A3128]">
                        {activeGroup
                          ? LANDMARK_CATEGORY_META[activeGroup.category].label
                          : 'Destinations'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExplorerCollapsed(true)}
                      aria-label="Collapse destination explorer"
                      title="Collapse panel to widen map"
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-[#F2EFE8] hover:text-[#1A3128]"
                    >
                      <PanelRightClose className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Tour control bar with thin bronze progress hairline */}
                  <div className="border-y border-[#E2DACB] py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-muted">
                        {tour.mode === 'preview'
                          ? 'Previewing Route'
                          : tour.mode === 'locked'
                            ? 'Selection Locked'
                            : tour.isEffectivePlaying
                              ? 'Guided Tour'
                              : 'Paused'}{' '}
                        · {String(tour.tourIndex + 1).padStart(2, '0')}/
                        {String(tour.tourSequence.length).padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1">
                        {!reducedMotion && tour.tourSequence.length > 1 ? (
                          <button
                            type="button"
                            onClick={tour.togglePlayPause}
                            aria-label={tour.isPlaying ? 'Pause guided map tour' : 'Play guided map tour'}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-xs px-2 font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#1A3128] transition-colors hover:bg-[#F2EFE8]"
                          >
                            {tour.isPlaying ? (
                              <>
                                <Pause className="h-3 w-3" aria-hidden="true" />
                                <span>Pause</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" aria-hidden="true" />
                                <span>Play</span>
                              </>
                            )}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={tour.nextDestination}
                          aria-label="Next destination"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-xs text-[#1A3128] transition-colors hover:bg-[#F2EFE8]"
                        >
                          <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 h-[1.5px] w-full overflow-hidden bg-[#EAE3D5]">
                      <div
                        className="h-full origin-left bg-[#7B5822]"
                        style={{
                          transform: `scaleX(${tour.isEffectivePlaying ? tour.progress : 1})`,
                          opacity: tour.isEffectivePlaying ? 1 : 0.3,
                        }}
                      />
                    </div>
                  </div>

                  {/* Clean typographic destination list for selected category */}
                  <ul className="divide-y divide-[#E5DEC9]" aria-label="Category destinations">
                    {(activeGroup?.items ?? []).map((lm) => {
                      const isActive = lm.id === activeLandmarkId;
                      const isHovered = lm.id === tour.hoveredLandmarkId;
                      return (
                        <li key={lm.id}>
                          <button
                            type="button"
                            onClick={() => tour.selectLandmark(lm)}
                            onMouseEnter={() => tour.hoverLandmark(lm.id)}
                            onMouseLeave={() => tour.hoverLandmark(null)}
                            onFocus={() => tour.hoverLandmark(lm.id)}
                            onBlur={() => tour.hoverLandmark(null)}
                            aria-pressed={lm.id === tour.lockedLandmarkId}
                            className={`relative block w-full cursor-pointer py-4 pl-3.5 pr-2 text-left transition-colors ${
                              isActive
                                ? 'bg-[#F2EFE8]/85 text-[#1A3128]'
                                : isHovered
                                  ? 'bg-[#F2EFE8]/50 text-[#1A3128]'
                                  : 'text-ink-secondary hover:bg-[#F2EFE8]/45 hover:text-[#1A3128]'
                            }`}
                          >
                            {isActive ? (
                              <span
                                className="absolute inset-y-2 left-0 w-[2px] bg-[#7B5822]"
                                aria-hidden="true"
                              />
                            ) : null}

                            <div className="flex items-start justify-between gap-2">
                              <span className="font-display text-[19px] font-medium leading-snug text-[#1A3128]">
                                {lm.name}
                              </span>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[10.5px] tabular-nums text-ink-muted">
                              {typeof lm.driveTimeMinutes === 'number' ? (
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    isActive ? 'font-semibold text-[#1A3128]' : ''
                                  }`}
                                >
                                  <Clock className="h-3 w-3 text-[#7B5822]" aria-hidden="true" />
                                  ~{lm.driveTimeMinutes} min
                                </span>
                              ) : null}
                              {typeof lm.distanceKm === 'number' ? (
                                <span className="inline-flex items-center gap-1">
                                  <Navigation className="h-2.5 w-2.5 text-[#7B5822]" aria-hidden="true" />
                                  {lm.distanceKm.toFixed(1)} km
                                </span>
                              ) : null}
                              {lm.routeStatus === 'unlinked' ? (
                                <span className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-[#84342C]">
                                  No route linked
                                </span>
                              ) : lm.routeStatus === 'missing' ? (
                                <span className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-[#84342C]">
                                  Route missing
                                </span>
                              ) : lm.routeStatus === 'insufficient' ? (
                                <span className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-[#84342C]">
                                  &lt;2 pts
                                </span>
                              ) : null}
                            </div>

                            <AnimatePresence initial={false}>
                              {isActive && lm.description ? (
                                <motion.p
                                  initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                                  transition={{ duration: 0.24, ease: MOTION_EASE.editorial }}
                                  className="overflow-hidden pt-2 text-[12.5px] leading-relaxed text-ink-secondary"
                                >
                                  {lm.description}
                                </motion.p>
                              ) : null}
                            </AnimatePresence>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </aside>

            {/* Mobile Collapsible Bottom Destination Drawer (< lg) */}
            <div className="border-t border-[#E2DACB] lg:hidden">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen((o) => !o)}
                aria-expanded={mobileDrawerOpen}
                className="flex w-full cursor-pointer items-center justify-between py-3.5 text-left"
              >
                <div>
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#7B5822]">
                    {activeGroup ? LANDMARK_CATEGORY_META[activeGroup.category].label : 'Destinations'}
                  </span>
                  <p className="font-display text-xl font-medium text-[#1A3128]">
                    {activeGroup ? `${activeGroup.items.length} Destinations` : 'Explore'}
                  </p>
                </div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[#DDD4C2] text-[#1A3128]">
                  {mobileDrawerOpen ? (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {mobileDrawerOpen ? (
                  <motion.ul
                    initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: MOTION_EASE.editorial }}
                    className="divide-y divide-[#E5DEC9] overflow-hidden border-t border-[#E5DEC9]"
                  >
                    {(activeGroup?.items ?? []).map((lm) => {
                      const isActive = lm.id === activeLandmarkId;
                      return (
                        <li key={lm.id}>
                          <button
                            type="button"
                            onClick={() => tour.selectLandmark(lm)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-3 py-3.5 pl-3 pr-1 text-left ${
                              isActive ? 'border-l-2 border-[#7B5822] bg-[#F2EFE8]' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-display text-lg font-medium text-[#1A3128]">
                                {lm.name}
                              </p>
                              {isActive && lm.description ? (
                                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                                  {lm.description}
                                </p>
                              ) : null}
                            </div>
                            <div className="shrink-0 text-right font-mono text-[10px] tabular-nums text-ink-muted">
                              {typeof lm.driveTimeMinutes === 'number' ? (
                                <p className="font-semibold text-[#1A3128]">~{lm.driveTimeMinutes} min</p>
                              ) : null}
                              {typeof lm.distanceKm === 'number' ? <p>{lm.distanceKm.toFixed(1)} km</p> : null}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </motion.ul>
                ) : null}
              </AnimatePresence>
            </div>
          </div>

          {/* C. Bottom "At a Glance" Travel Highlights Strip (real project data only) */}
          {atAGlanceItems.length > 0 ? (
            <div className="mt-12 border-y border-[#E2DACB] py-6 sm:py-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-10">
                <div className="shrink-0">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#7B5822]">
                    At a Glance
                  </p>
                  {mapConfig.isDemoData ? (
                    <p className="mt-0.5 font-mono text-[9.5px] text-ink-muted">Illustrative Demo</p>
                  ) : null}
                </div>

                <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                  {atAGlanceItems.map((lm) => {
                    const isSelected = lm.id === activeLandmarkId;
                    return (
                      <button
                        key={`glance-${lm.id}`}
                        type="button"
                        onClick={() => {
                          if (explorerCollapsed) setExplorerCollapsed(false);
                          tour.selectLandmark(lm);
                        }}
                        className="group cursor-pointer border-l border-[#DCD3C4] pl-4 text-left transition-colors hover:border-[#7B5822]"
                      >
                        <p className="font-display text-2xl font-medium tabular-nums text-[#1A3128] transition-colors group-hover:text-[#7B5822] sm:text-[28px]">
                          {typeof lm.driveTimeMinutes === 'number'
                            ? `~${lm.driveTimeMinutes} min`
                            : typeof lm.distanceKm === 'number'
                              ? `${lm.distanceKm.toFixed(1)} km`
                              : '—'}
                        </p>
                        <p
                          className={`mt-1 line-clamp-1 font-mono text-[10px] uppercase tracking-[0.09em] ${
                            isSelected ? 'font-semibold text-[#7B5822]' : 'text-ink-muted'
                          }`}
                        >
                          {lm.name.replace(/\s*\(Demo\)\s*/i, '').trim()}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Container>

      {/* Fullscreen interactive map overlay */}
      <AnimatePresence>
        {fullscreen ? (
          <motion.div
            key="connectivity-fullscreen"
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen interactive connectivity map"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex flex-col bg-[#0F1B16]/94 p-3 backdrop-blur-sm sm:p-6"
          >
            <div className="mb-3 flex items-center justify-between gap-4 text-[#FAF8F4]">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate font-display text-2xl font-medium">
                  {mapConfig.projectLabel}
                </span>
                <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-[#FAF8F4]/70 sm:inline">
                  · Interactive Connectivity
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Close fullscreen map"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#FAF8F4]/30 text-[#FAF8F4] transition-colors hover:bg-[#FAF8F4] hover:text-[#1A3128]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1">
              <ConnectivitySvgMap
                variant="editorial"
                mapConfig={mapConfig}
                landmarks={tour.tourSequence}
                selectedLandmarkId={selectedBaseLandmarkId}
                hoveredLandmarkId={tour.hoveredLandmarkId}
                selectionMode={tour.mode}
                onSelectLandmark={tour.selectLandmark}
                onHoverLandmark={tour.hoverLandmark}
                onUnlockAndResume={tour.clearLockAndResume}
                isFullscreen
                onToggleFullscreen={() => setFullscreen(false)}
                isDemoData={mapConfig.isDemoData}
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
