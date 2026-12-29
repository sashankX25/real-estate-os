export type ClassValue = string | false | null | undefined;

/** Minimal conditional class name joiner without extra runtime dependencies. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}

/** Formats an area value in square feet using Indian numbering conventions. */
export function formatSqFt(value: number): string {
  return `${new Intl.NumberFormat('en-IN').format(value)} sq.ft`;
}

/** Checks the user's OS reduced-motion preference safely in browser environments. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
