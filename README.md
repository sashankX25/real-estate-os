# Real Estate OS

Reusable frontend platform foundation for a multi-property real estate ecosystem:

1. Corporate company website
2. Dynamic, data-driven project microsites (`/projects/:slug`)
3. Admin CMS (`/admin`)
4. Interactive SVG masterplan editor and viewer
5. Interactive location maps

**Current phase:** Phase 0 — Project Foundation (strictly shell, design system, data contracts, motion foundation, and health-check screen). No corporate pages, project microsites, CMS, masterplan editor, or live backend are included yet.

## Stack

- React 19 + TypeScript 5.9 + Vite 6
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router v7
- GSAP + ScrollTrigger & Framer Motion (reduced-motion aware)
- Lucide React icons
- Supabase planned for database, authentication, and storage (contract prepared in `src/lib/supabase/`; live SDK deferred)
- Netlify deployment configuration (`netlify.toml`, `public/_redirects`)

## Quick Start

```bash
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # Run strict TypeScript checks
npm run build      # Typecheck + production bundle to dist/
npm run preview    # Preview production bundle locally
```

During local development (`npm run dev`), the prototype SVG marker editor is available at `/dev/masterplan-editor` (excluded from production builds via `import.meta.env.DEV`).

Copy `.env.example` to `.env` if configuring environment values later. Never commit secrets.

## Folder Structure

```text
src/
├── assets/         # Licensed local brand/media assets
├── components/
│   ├── layout/     # Header, footer, skip link
│   └── ui/         # Reusable design-system primitives
├── config/         # Typed env reader, routes, site meta
├── data/           # Clearly labeled demo/foundation metadata
├── hooks/          # useReducedMotion, useDocumentMeta
├── layouts/        # AppShell, themeable MicrositeShell
├── lib/            # utils, motion engine, supabase contracts
├── pages/          # HealthHomePage, NotFoundPage
├── styles/         # CSS design tokens
└── types/          # Domain data model interfaces
docs/               # Architecture, design system, data model, roadmap
```

## Demo Data Notice

All status items and token swatches rendered in Phase 0 are labeled foundation/demo metadata. No third-party design-reference assets, copy, or code are included.
