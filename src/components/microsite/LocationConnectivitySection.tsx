import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, X } from 'lucide-react';
import {
  ConnectivityAccordion,
  ConnectivitySvgMap,
  useConnectivityTour,
} from '@/components/location';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import {
  SCHEMATIC_VIEWBOX,
  studioDocumentToLandmarks,
  studioDocumentToMapConfig,
  SYLVAN_GROVE_STUDIO_DOCUMENT,
} from '@/data/connectivity';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { buildDefaultConnectivityDocForProject, useCmsVersion } from '@/lib/cms';
import { hydrateArtworkFromStorage, loadStudioDocumentLocal } from '@/lib/connectivity';
import type {
  ConnectivityArtwork,
  ConnectivityMapConfig,
  LocationLandmark,
  ProjectLocationInfo,
} from '@/types';

export interface LocationConnectivitySectionProps {
  readonly location: ProjectLocationInfo;
  readonly projectId?: string;
  readonly projectName?: string;
  readonly isDemoData?: boolean;
}

export function LocationConnectivitySection({
  location,
  projectId,
  projectName = 'Project Site',
  isDemoData = true,
}: LocationConnectivitySectionProps) {
  const reducedMotion = useReducedMotion();
  const cmsVersion = useCmsVersion();
  const compositionRef = useRef<HTMLDivElement>(null);

  const fallbackStudioDoc = useMemo(() => {
    if (!projectId) return SYLVAN_GROVE_STUDIO_DOCUMENT;
    return buildDefaultConnectivityDocForProject({ id: projectId, name: projectName, isDemoData });
  }, [projectId, projectName, isDemoData]);

  // Merge local per-project Studio overrides over project fallback document (if saved in CMS/Studio).
  const studioOverride = useMemo(() => {
    void cmsVersion;
    if (!projectId) return null;
    if (projectId === SYLVAN_GROVE_STUDIO_DOCUMENT.artwork.projectId) {
      return loadStudioDocumentLocal(projectId, SYLVAN_GROVE_STUDIO_DOCUMENT);
    }
    const loaded = loadStudioDocumentLocal(projectId, fallbackStudioDoc);
    // Only override static location when user explicitly saved a local Studio document for this project.
    const hasSaved =
      typeof window !== 'undefined' &&
      Boolean(
        window.localStorage.getItem(`reos.connectivity.v1.${projectId}.artwork`) ||
          window.localStorage.getItem(`reos.connectivity.v1.${projectId}.destinations`) ||
          window.localStorage.getItem(`reos.connectivity.v1.${projectId}.routes`),
      );
    return hasSaved ? loaded : null;
  }, [projectId, fallbackStudioDoc, cmsVersion]);

  const [hydratedArtwork, setHydratedArtwork] = useState<ConnectivityArtwork | null>(null);

  useEffect(() => {
    if (!studioOverride) {
      setHydratedArtwork(null);
      return;
    }
    const baseArt = studioOverride.artwork;
    const needsHydration =
      Boolean(baseArt.artworkBlobKey) ||
      Boolean(baseArt.imageUrl && baseArt.imageUrl.startsWith('data:image/'));
    if (!needsHydration) {
      setHydratedArtwork(baseArt);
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
    });

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [studioOverride, fallbackStudioDoc.artwork]);

  const effectiveLandmarks = useMemo<readonly LocationLandmark[]>(() => {
    if (studioOverride) return studioDocumentToLandmarks(studioOverride);
    return location.landmarks;
  }, [studioOverride, location.landmarks]);

  const mapConfig = useMemo<ConnectivityMapConfig>(() => {
    if (studioOverride) {
      return studioDocumentToMapConfig({
        ...studioOverride,
        artwork: hydratedArtwork ?? studioOverride.artwork,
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

  // ONE shared state controller driving map, accordion, route, card, autoplay tour & hover preview.
  const tour = useConnectivityTour({
    landmarks: effectiveLandmarks,
    intervalMs: 4500,
    reducedMotion,
    containerRef: compositionRef,
  });

  const [fullscreen, setFullscreen] = useState(false);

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

  const expandedCategories = useMemo(
    () => (tour.expandedCategory ? [tour.expandedCategory] : []),
    [tour.expandedCategory],
  );

  return (
    <Section
      id="location"
      tone="muted"
      spacing="spacious"
      className="scroll-mt-16 border-y border-border"
    >
      <Container>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                Location &amp; Connectivity
              </p>
              {mapConfig.isDemoData ? (
                <Badge tone="neutral">Illustrative Demo Data</Badge>
              ) : null}
            </div>
            <h2 className="mt-3 font-display text-4xl font-medium leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl">
              Positioned along emerging corridors.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-secondary">
              {location.corridorSummary}
            </p>
          </div>

          <p className="inline-flex max-w-sm items-start gap-2 font-mono text-[11px] leading-relaxed text-ink-muted">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
            <span>{location.addressLine}</span>
          </p>
        </div>

        <div
          ref={compositionRef}
          className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.72fr)_minmax(310px,0.92fr)] lg:items-start"
        >
          <ConnectivitySvgMap
            mapConfig={mapConfig}
            landmarks={tour.tourSequence}
            selectedLandmarkId={tour.lockedLandmarkId ?? tour.tourSequence[tour.tourIndex]?.id ?? null}
            hoveredLandmarkId={tour.hoveredLandmarkId}
            selectionMode={tour.mode}
            onSelectLandmark={tour.selectLandmark}
            onHoverLandmark={tour.hoverLandmark}
            onUnlockAndResume={tour.clearLockAndResume}
            onToggleFullscreen={() => setFullscreen(true)}
            isDemoData={mapConfig.isDemoData}
          />

          <div className="space-y-3.5">
            <ConnectivityAccordion
              landmarks={tour.tourSequence}
              expandedCategories={expandedCategories}
              onToggleCategory={tour.toggleCategory}
              selectedLandmarkId={tour.lockedLandmarkId ?? tour.tourSequence[tour.tourIndex]?.id ?? null}
              hoveredLandmarkId={tour.hoveredLandmarkId}
              onSelectLandmark={tour.selectLandmark}
              onHoverLandmark={tour.hoverLandmark}
              tourControls={{
                isPlaying: tour.isPlaying,
                isEffectivePlaying: tour.isEffectivePlaying,
                progress: tour.progress,
                currentIndex: tour.tourIndex,
                totalCount: tour.tourSequence.length,
                mode: tour.mode,
                onTogglePlayPause: tour.togglePlayPause,
                onNext: tour.nextDestination,
              }}
            />

            <p className="font-mono text-[10.5px] leading-relaxed text-ink-muted">
              • {location.mapPlaceholderNote} Route curves are illustrative schematic styling, not
              exact road geometry; distances and drive times are admin-entered values, never
              computed from SVG geometry.
            </p>
          </div>
        </div>
      </Container>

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
            className="fixed inset-0 z-50 flex flex-col bg-surface-deep/92 p-3 backdrop-blur-sm sm:p-6"
          >
            <div className="mb-3 flex items-center justify-between gap-4 text-ink-inverse">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate font-display text-2xl font-medium">
                  {mapConfig.projectLabel}
                </span>
                <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-ink-inverse-muted sm:inline">
                  · Interactive Connectivity
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Close fullscreen map"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink-inverse/30 bg-surface-deep/50 text-ink-inverse transition-colors hover:bg-ink-inverse hover:text-surface-deep"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1">
              <ConnectivitySvgMap
                mapConfig={mapConfig}
                landmarks={tour.tourSequence}
                selectedLandmarkId={tour.lockedLandmarkId ?? tour.tourSequence[tour.tourIndex]?.id ?? null}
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
    </Section>
  );
}
