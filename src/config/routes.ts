/**
 * Centralized route definitions and builders.
 * Phase 0 mounts only the foundation health route and a clean 404 fallback;
 * corporate, microsite, and admin paths are reserved here for subsequent phases.
 */
export const ROUTES = {
  root: '/',
  corporate: {
    projects: '/projects',
    about: '/about',
    contact: '/contact',
  },
  microsite: {
    pattern: '/projects/:projectSlug/*',
    bySlug: (slug: string) => `/projects/${encodeURIComponent(slug)}`,
    masterplan: (slug: string) => `/projects/${encodeURIComponent(slug)}/masterplan`,
    location: (slug: string) => `/projects/${encodeURIComponent(slug)}/location`,
  },
  admin: {
    root: '/admin',
  },
} as const;
