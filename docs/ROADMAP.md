# Roadmap

## Phase 0 — Project Foundation (Completed)
- Inspect workspace and preserve unrelated repositories.
- Initialize React 19 + TypeScript + Vite 6 + Tailwind CSS v4 project.
- Configure GSAP + ScrollTrigger, Framer Motion (`reducedMotion="user"`), and Lucide React.
- Establish design system tokens, typography, responsive layout primitives, and reusable `AppShell` / `MicrositeShell`.
- Define domain TypeScript schemas and Supabase repository contract without connecting a live backend.
- Add minimal health-check home screen, Netlify config, Git setup, and core documentation.

## Phase 1 — Corporate Company Website (Completed)
- Data-driven corporate homepage (`CorporateHomePage`) at `/` with `HealthHomePage` preserved at `/status`.
- Cohesive local WebP architectural imagery, sticky header + mobile drawer, parallax hero, philosophy, animated stats, demo portfolio cards + preview modal, expertise, deep-forest editorial showcase, validated demo enquiry form, and footer.
- GSAP ScrollTrigger scroll choreography and Framer Motion micro-interactions with reduced-motion degradation.

## Phase 2 — Dynamic Project Microsite Engine (Completed)
- Reusable data-driven microsite template at `/projects/:projectSlug` composing sticky nav, hero, overview/highlights, animated stats, showcase, amenities carousel, categorized specifications, gallery lightbox, location/connectivity list with Phase 3 map slot, static masterplan preview with real WebP download, preselected enquiry form, and footer.
- Added fictional flagship demo project **The Sylvan Grove** (`sylvan-grove-estates`) and linked all corporate homepage project cards to working microsite routes.

## Phase 3 — Interactive SVG Masterplan & Location Maps
- Pan/zoom interactive SVG masterplan viewer with plot status filtering and unit detail drawer.
- Masterplan editor for mapping SVG geometry to unit inventory records.
- Interactive location map with categorized landmarks, distances, and drive-time filters.

## Phase 4 — Supabase Backend Integration
- Install `@supabase/supabase-js`, create SQL migrations with RLS policies, Auth, and Storage buckets.
- Implement `RealEstateRepository` Supabase adapter replacing demo fixtures.

## Phase 5 — Admin CMS & Launch Hardening
- Role-based CMS (`/admin`) for projects, amenities, masterplans, media, and lead pipeline.
- End-to-end testing, accessibility/performance audits, SEO/OG hardening, and Netlify production deploy.
