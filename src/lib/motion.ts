import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './utils';

let isGsapRegistered = false;

/**
 * Registers GSAP plugins exactly once at application startup.
 * Respects user reduced-motion preferences by keeping global helpers safe to call.
 */
export function initMotionEngine(): void {
  if (isGsapRegistered) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({
    ease: 'power3.out',
    duration: prefersReducedMotion() ? 0 : 0.7,
  });
  isGsapRegistered = true;
}

/** Shared Framer Motion transition presets aligned with CSS tokens. */
export const MOTION_EASE = {
  editorial: [0.22, 1, 0.36, 1] as const,
  standard: [0.4, 0, 0.2, 1] as const,
};

export const MOTION_SPRING = {
  gentle: { type: 'spring' as const, stiffness: 220, damping: 28, mass: 0.9 },
  crisp: { type: 'spring' as const, stiffness: 360, damping: 32, mass: 0.8 },
};

/**
 * Helper to wrap GSAP ScrollTrigger animations with automatic reduced-motion
 * gating and proper React cleanup.
 */
export function withScrollMotion(
  scope: HTMLElement | null,
  setup: (context: gsap.Context) => void,
): () => void {
  if (!scope || prefersReducedMotion()) {
    return () => {};
  }
  initMotionEngine();
  const ctx = gsap.context((self) => setup(self), scope);
  return () => ctx.revert();
}

export { gsap, ScrollTrigger };
