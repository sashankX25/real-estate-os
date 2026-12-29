import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, X } from 'lucide-react';
import { ConnectivityAccordion, ConnectivitySvgMap } from '@/components/location';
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
import { hydrateArtworkFromStorage, loadStudioDocumentLocal } from '@/lib/connectivity';
import type {
  ConnectivityArtwork,
  ConnectivityMapConfig,
  LandmarkCategory,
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

  // Merge local Studio overrides (if saved in dev Studio) over default demo document.
  const studioOverride = useMemo(() => {
    if (!projectId) return null;
    if (projectId === SYLVAN_GROVE_STUDIO_DOCUMENT.artwork.projectId) {
      return loadStudioDocumentLocal(projectId, SYLVAN_GROVE_STUDIO_DOCUMENT);
    }
    return null;
  }, [projectId]);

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
    void hydrateArtworkFromStorage(baseArt, SYLVAN_GROVE_STUDIO_DOCUMENT.artwork).then((res) => {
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
  }, [studioOverride]);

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

  const initialLandmark = effectiveLandmarks[0] ?? null;

  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(
    initialLandmark?.id ?? null,
  );
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<readonly LandmarkCategory[]>(
    initialLandmark ? [initialLandmark.category] : ['connectivity'],
  );
  const [fullscreen, setFullscreen] = useState(false);

  const handleSelectLandmark = useCallback((landmark: LocationLandmark | null) => {
    if (!landmark) {
      setSelectedLandmarkId(null);
      return;
    }
    setSelectedLandmarkId(landmark.id);
    setExpandedCategories((prev) =>
      prev.includes(landmark.category) ? prev : [...prev, landmark.category],
    );
  }, []);

  const handleHoverLandmark = useCallback((landmarkId: string | null) => {
    setHoveredLandmarkId(landmarkId);
    if (!landmarkId) return;
    const match = effectiveLandmarks.find((l) => l.id === landmarkId);
    if (match) {
      setExpandedCategories((prev) =>
        prev.includes(match.category) ? prev : [...prev, match.category],
      );
    }
  }, [effectiveLandmarks]);

  const handleToggleCategory = useCallback((category: LandmarkCategory) => {
    setExpandedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  }, []);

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

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] lg:items-start">
          <ConnectivitySvgMap
            mapConfig={mapConfig}
            landmarks={effectiveLandmarks}
            selectedLandmarkId={selectedLandmarkId}
            hoveredLandmarkId={hoveredLandmarkId}
            onSelectLandmark={handleSelectLandmark}
            onHoverLandmark={handleHoverLandmark}
            onToggleFullscreen={() => setFullscreen(true)}
            isDemoData={mapConfig.isDemoData}
          />

          <div className="space-y-4">
            <ConnectivityAccordion
              landmarks={effectiveLandmarks}
              expandedCategories={expandedCategories}
              onToggleCategory={handleToggleCategory}
              selectedLandmarkId={selectedLandmarkId}
              hoveredLandmarkId={hoveredLandmarkId}
              onSelectLandmark={handleSelectLandmark}
              onHoverLandmark={handleHoverLandmark}
            />

            <p className="font-mono text-[11px] leading-relaxed text-ink-muted">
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
                landmarks={effectiveLandmarks}
                selectedLandmarkId={selectedLandmarkId}
                hoveredLandmarkId={hoveredLandmarkId}
                onSelectLandmark={handleSelectLandmark}
                onHoverLandmark={handleHoverLandmark}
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
