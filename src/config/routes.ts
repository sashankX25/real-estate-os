/**
 * Centralized route definitions and builders.
 * Phase 1 mounts the corporate homepage at `/` and retains the Phase 0 health view at `/status`.
 * Project microsite and admin CMS paths remain reserved for future phases.
 */
export const ROUTES = {
  root: '/',
  founder: '/founder',
  privacy: '/privacy',
  cookies: '/cookies',
  terms: '/terms',
  disclaimer: '/disclaimer',
  grievance: '/grievance',
  status: '/status',
  corporate: {
    overview: '#overview',
    projects: '#projects',
    expertise: '#expertise',
    showcase: '#showcase',
    testimonials: '#testimonials',
    enquire: '#enquire',
  },
  microsite: {
    pattern: '/projects/:projectSlug/*',
    bySlug: (slug: string) => `/projects/${encodeURIComponent(slug)}`,
    masterplan: (slug: string) => `/projects/${encodeURIComponent(slug)}/masterplan`,
    location: (slug: string) => `/projects/${encodeURIComponent(slug)}/location`,
  },
  admin: {
    root: '/admin',
    login: '/admin/login',
    projects: '/admin/projects',
    projectEdit: (id: string) => `/admin/projects/${encodeURIComponent(id)}`,
    projectPreview: (id: string) => `/admin/projects/${encodeURIComponent(id)}/preview`,
    enquiries: '/admin/enquiries',
    media: '/admin/media',
    settings: '/admin/settings',
    homepage: '/admin/homepage',
    homepagePreview: '/admin/homepage/preview',
    founderPreview: '/admin/founder/preview',
    themes: '/admin/themes',
    status: '/admin/status',
  },
  dev: {
    masterplanEditor: '/dev/masterplan-editor',
    connectivityStudio: '/dev/connectivity-studio',
    connectivityStudioLogin: '/dev/connectivity-studio/login',
  },
} as const;
