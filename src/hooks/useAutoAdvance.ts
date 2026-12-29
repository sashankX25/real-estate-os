import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export interface UseAutoAdvanceOptions {
  readonly count: number;
  readonly intervalMs?: number;
  readonly paused?: boolean;
  readonly onAdvance: () => void;
}

/**
 * Fires `onAdvance` on a fixed interval while active.
 * Automatically suspends when:
 * - `count <= 1`
 * - `paused` is true (hover, focus, or user toggle)
 * - `prefers-reduced-motion: reduce` is enabled
 * - the browser tab/document is hidden (`visibilitychange`)
 */
export function useAutoAdvance({
  count,
  intervalMs = 2000,
  paused = false,
  onAdvance,
}: UseAutoAdvanceOptions): { readonly isPageVisible: boolean; readonly isActive: boolean } {
  const reducedMotion = useReducedMotion();
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  );
  const callbackRef = useRef(onAdvance);
  callbackRef.current = onAdvance;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => setIsPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const isActive = count > 1 && !paused && !reducedMotion && isPageVisible;

  useEffect(() => {
    if (!isActive) return;
    const id = window.setInterval(() => callbackRef.current(), intervalMs);
    return () => window.clearInterval(id);
  }, [isActive, intervalMs]);

  return { isPageVisible, isActive };
}
