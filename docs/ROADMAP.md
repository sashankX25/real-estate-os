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

## Phase 2 — Dynamic Project Microsite Engine
- Route-driven microsites at `/projects/:projectSlug` using `MicrositeShell` and per-project themes.
- Highlights, gallery, amenities, layered specifications, pricing, RERA disclosure, brochure download, and enquiry capture.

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
