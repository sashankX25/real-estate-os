# Architecture

## Overview

Real Estate OS is structured as a data-driven React SPA built to host a corporate site alongside independent, themeable project microsites, an internal CMS, interactive SVG masterplans, and location maps from one codebase.

## Layer Boundaries

| Layer | Directory | Responsibility |
| --- | --- | --- |
| Configuration | `src/config/` | Environment parsing (`env.ts`), route constants (`routes.ts`), platform metadata (`site.ts`). |
| Domain Models | `src/types/` | Pure TypeScript contracts for companies, projects, masterplans, locations, leads, and CMS blocks. |
| Data & Adapters | `src/data/`, `src/lib/supabase/` | Demo fixtures now; repository interface (`RealEstateRepository`) ready for Supabase later. |
| Motion & Utilities | `src/lib/`, `src/hooks/` | Single GSAP + ScrollTrigger registration, Framer Motion presets, reduced-motion hooks, SEO meta helper. |
| UI Primitives | `src/components/ui/` | Reusable, project-agnostic building blocks (`Container`, `Section`, `Surface`, `Badge`, `Button`, `Divider`). |
| Layout Chrome & Shells | `src/components/layout/`, `src/layouts/` | `AppShell` for corporate/platform pages; `MicrositeShell` with CSS custom-property theme overrides for `/projects/:slug`. |
| Pages | `src/pages/` | Route-level composition. Phase 0 exposes only `HealthHomePage` and `NotFoundPage`. |

## Multi-Microsite Strategy

- Each project renders from a `ProjectRecord` object rather than hardcoded JSX.
- `MicrositeShell` accepts optional `ProjectTheme` values (`primaryColor`, `accentColor`, `surfaceColor`) injected as CSS custom properties (`--re-brand`, `--re-accent`, `--re-canvas`) scoped to the microsite container.
- Route builders in `src/config/routes.ts` reserve `/projects/:projectSlug/*`, `/projects/:projectSlug/masterplan`, and `/projects/:projectSlug/location`.

## Backend Readiness (Supabase Deferred)

- `src/lib/supabase/config.ts` checks `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` without importing `@supabase/supabase-js` or exposing secrets.
- `src/lib/supabase/schema.ts` centralizes planned table and storage bucket names (`SUPABASE_TABLES`, `SUPABASE_BUCKETS`).
- `RealEstateRepository` decouples components from transport so demo data and live Supabase adapters are interchangeable.

## Motion & Accessibility

- Framer Motion is wrapped in `<MotionConfig reducedMotion="user">` at the app root.
- GSAP ScrollTrigger runs through `withScrollMotion()`, which skips scroll animations when `prefers-reduced-motion: reduce` is active and reverts contexts on unmount.
- Global CSS disables transitions/animations and smooth scrolling under `prefers-reduced-motion: reduce`.
- Semantic HTML landmarks, `SkipLink`, visible `:focus-visible` outlines, and WCAG-mindful contrast are built in.

## Deployment (Netlify)

- `netlify.toml` configures `npm run build` → `dist/`, Node 22, SPA fallback redirects, security headers, and immutable asset caching.
- `public/_redirects` mirrors SPA routing fallback (`/* /index.html 200`).
