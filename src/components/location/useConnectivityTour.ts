import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { LANDMARK_CATEGORY_ORDER } from '@/data/connectivity';
import type { LandmarkCategory, LocationLandmark } from '@/types';

export type ConnectivitySelectionMode = 'preview' | 'locked' | 'tour' | 'idle';

export interface UseConnectivityTourOptions {
  readonly landmarks: readonly LocationLandmark[];
  readonly categoryOrder?: readonly LandmarkCategory[];
  /** Autoplay dwell time per destination (default 4500ms within 4–5s spec). */
  readonly intervalMs?: number;
  readonly reducedMotion: boolean;
  readonly containerRef: RefObject<HTMLElement | null>;
  /** Allow starting autoplay immediately (useful in Studio preview) without waiting for intersection. */
  readonly autoStart?: boolean;
}

export interface ConnectivityTourState {
  readonly tourSequence: readonly LocationLandmark[];
  readonly tourIndex: number;
  readonly activeLandmarkId: string | null;
  readonly activeLandmark: LocationLandmark | null;
  readonly lockedLandmarkId: string | null;
  readonly hoveredLandmarkId: string | null;
  readonly expandedCategory: LandmarkCategory | null;
  readonly isPreviewingHover: boolean;
  readonly mode: ConnectivitySelectionMode;
  readonly isPlaying: boolean;
  readonly isEffectivePlaying: boolean;
  readonly progress: number;
  readonly hasEnteredViewport: boolean;
  readonly selectLandmark: (landmark: LocationLandmark | null) => void;
  readonly hoverLandmark: (landmarkId: string | null) => void;
  readonly toggleCategory: (category: LandmarkCategory) => void;
  readonly togglePlayPause: () => void;
  readonly nextDestination: () => void;
  readonly clearLockAndResume: () => void;
}

/**
 * Single shared state controller coordinating the connectivity map, accordion,
 * animated route, destination card, guided autoplay tour, and hover preview.
 *
 * Guarantees ONE timer across the entire composition:
 * - Auto-starts when entering the viewport (respects `prefers-reduced-motion`).
 * - Pauses when page is hidden, map leaves the viewport, or user hovers/clicks.
 * - Manual click locks selection, pauses autoplay, and sets the resume position.
 * - Hover/focus temporarily previews another destination without destroying lock or tour index.
 */
export function useConnectivityTour({
  landmarks,
  categoryOrder = LANDMARK_CATEGORY_ORDER,
  intervalMs = 4500,
  reducedMotion,
  containerRef,
  autoStart = false,
}: UseConnectivityTourOptions): ConnectivityTourState {
  // Ordered sequentially by category so the guided tour expands each category cleanly in order.
  const tourSequence = useMemo(() => {
    const ordered: LocationLandmark[] = [];
    for (const cat of categoryOrder) {
      for (const lm of landmarks) {
        if (lm.category === cat) ordered.push(lm);
      }
    }
    // Append any landmarks using legacy/custom categories not listed in categoryOrder.
    const includedIds = new Set(ordered.map((l) => l.id));
    for (const lm of landmarks) {
      if (!includedIds.has(lm.id)) ordered.push(lm);
    }
    return ordered;
  }, [landmarks, categoryOrder]);

  const [tourIndex, setTourIndex] = useState(0);
  const [lockedLandmarkId, setLockedLandmarkId] = useState<string | null>(null);
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<string | null>(null);
  const [manualCategory, setManualCategory] = useState<LandmarkCategory | null | undefined>(
    undefined,
  );
  const [isPlaying, setIsPlaying] = useState(() => !reducedMotion);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(autoStart);
  const [isInViewport, setIsInViewport] = useState(autoStart);
  const [isPageHidden, setIsPageHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );
  const [progress, setProgress] = useState(0);

  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  // Sync default autoplay intent if reduced-motion preference changes.
  useEffect(() => {
    if (reducedMotion) {
      setIsPlaying(false);
    }
  }, [reducedMotion]);

  // Keep tourIndex inside valid bounds whenever landmarks change (e.g., Studio edits).
  useEffect(() => {
    if (tourSequence.length === 0) {
      setTourIndex(0);
      return;
    }
    if (tourIndex >= tourSequence.length) {
      setTourIndex(0);
    }
  }, [tourSequence.length, tourIndex]);

  // Viewport visibility via IntersectionObserver.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredViewport(true);
      setIsInViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsInViewport(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEnteredViewport(true);
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  // Page Visibility API pause/resume.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      setIsPageHidden(document.hidden);
      lastTickRef.current = null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const currentTourLandmark = tourSequence[tourIndex] ?? null;
  const lockedLandmark = useMemo(
    () => (lockedLandmarkId ? tourSequence.find((l) => l.id === lockedLandmarkId) ?? null : null),
    [lockedLandmarkId, tourSequence],
  );
  const baseLandmark = lockedLandmark ?? currentTourLandmark;
  const hoveredLandmark = useMemo(
    () => (hoveredLandmarkId ? tourSequence.find((l) => l.id === hoveredLandmarkId) ?? null : null),
    [hoveredLandmarkId, tourSequence],
  );

  // Hover temporarily overrides locked or tour destination without erasing either.
  const activeLandmark = hoveredLandmark ?? baseLandmark;
  const activeLandmarkId = activeLandmark?.id ?? null;
  const isPreviewingHover = Boolean(
    hoveredLandmarkId && hoveredLandmarkId !== (baseLandmark?.id ?? null),
  );

  const mode: ConnectivitySelectionMode = isPreviewingHover
    ? 'preview'
    : lockedLandmark
      ? 'locked'
      : activeLandmark
        ? 'tour'
        : 'idle';

  // One category expanded at a time during guided autoplay; follows active hover/lock/tour cleanly.
  const expandedCategory: LandmarkCategory | null =
    manualCategory !== undefined
      ? manualCategory
      : activeLandmark?.category ?? categoryOrder[0] ?? null;

  const isEffectivePlaying =
    isPlaying &&
    hasEnteredViewport &&
    isInViewport &&
    !isPageHidden &&
    !reducedMotion &&
    !hoveredLandmarkId &&
    !lockedLandmarkId &&
    tourSequence.length > 1;

  // Single shared rAF-driven timer (accurate progress + zero competing intervals).
  useEffect(() => {
    if (!isEffectivePlaying) {
      lastTickRef.current = null;
      return;
    }

    let frameId = 0;
    const step = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      } else {
        const delta = Math.min(250, now - lastTickRef.current);
        lastTickRef.current = now;
        elapsedRef.current += delta;

        if (elapsedRef.current >= intervalMs) {
          elapsedRef.current = 0;
          setProgress(0);
          setManualCategory(undefined);
          setTourIndex((prev) => (prev + 1) % tourSequence.length);
        } else {
          setProgress(elapsedRef.current / intervalMs);
        }
      }
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
      lastTickRef.current = null;
    };
  }, [isEffectivePlaying, intervalMs, tourSequence.length]);

  const selectLandmark = useCallback(
    (landmark: LocationLandmark | null) => {
      if (!landmark) {
        setLockedLandmarkId(null);
        setManualCategory(undefined);
        return;
      }
      const idx = tourSequence.findIndex((l) => l.id === landmark.id);
      if (idx >= 0) setTourIndex(idx);
      setLockedLandmarkId(landmark.id);
      setHoveredLandmarkId(null);
      setManualCategory(undefined);
      setIsPlaying(false);
      elapsedRef.current = 0;
      setProgress(0);
    },
    [tourSequence],
  );

  const hoverLandmark = useCallback((landmarkId: string | null) => {
    setHoveredLandmarkId(landmarkId);
    if (landmarkId !== null) {
      setManualCategory(undefined);
    }
    lastTickRef.current = null;
  }, []);

  const toggleCategory = useCallback(
    (category: LandmarkCategory) => {
      setIsPlaying(false);
      elapsedRef.current = 0;
      setProgress(0);
      setManualCategory((prev) => {
        const currentOpen = prev !== undefined ? prev : activeLandmark?.category ?? null;
        return currentOpen === category ? null : category;
      });
    },
    [activeLandmark?.category],
  );

  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        // Resuming from a locked manual selection unlocks and prepares the next tour item.
        if (lockedLandmarkId) {
          setLockedLandmarkId(null);
          if (tourSequence.length > 1) {
            setTourIndex((idx) => (idx + 1) % tourSequence.length);
          }
        }
        setManualCategory(undefined);
        elapsedRef.current = 0;
        setProgress(0);
        lastTickRef.current = null;
      }
      return next;
    });
  }, [lockedLandmarkId, tourSequence.length]);

  const nextDestination = useCallback(() => {
    if (tourSequence.length === 0) return;
    setLockedLandmarkId(null);
    setHoveredLandmarkId(null);
    setManualCategory(undefined);
    elapsedRef.current = 0;
    setProgress(0);
    lastTickRef.current = null;
    setTourIndex((prev) => (prev + 1) % tourSequence.length);
  }, [tourSequence.length]);

  const clearLockAndResume = useCallback(() => {
    setLockedLandmarkId(null);
    setManualCategory(undefined);
    elapsedRef.current = 0;
    setProgress(0);
    lastTickRef.current = null;
    if (!reducedMotion) setIsPlaying(true);
  }, [reducedMotion]);

  return {
    tourSequence,
    tourIndex,
    activeLandmarkId,
    activeLandmark,
    lockedLandmarkId,
    hoveredLandmarkId,
    expandedCategory,
    isPreviewingHover,
    mode,
    isPlaying,
    isEffectivePlaying,
    progress,
    hasEnteredViewport,
    selectLandmark,
    hoverLandmark,
    toggleCategory,
    togglePlayPause,
    nextDestination,
    clearLockAndResume,
  };
}
