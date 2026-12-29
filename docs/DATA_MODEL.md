# Data Model

TypeScript interfaces live in `src/types/` and map cleanly to the planned Supabase PostgreSQL schema (`src/lib/supabase/schema.ts`).

## Core Entities

| Type | Planned Table | Key Fields & Purpose |
| --- | --- | --- |
| `CompanyProfile` | `companies` | Legal/brand identity, tagline, corporate metrics, contact info, SEO metadata. |
| `ProjectRecord` | `projects` | Slug, name, status, category, pricing displays, RERA registrations, theme overrides, media, highlights, amenities, specs, SEO, `published`. |
| `ProjectAmenity` | `project_amenities` | Project-linked amenity catalog with category, description, icon name, optional media. |
| `ProjectSpecification` | `project_specifications` | Engineering/infrastructure specs grouped by layer (`surface`, `underground`, `structural`, `utilities`). |
| `MasterplanDocument` | `masterplans` | Project-linked SVG masterplan metadata (`viewBox`, background image URL, layers, version). |
| `MasterplanUnit` | `masterplan_units` | Individual plot/unit code, phase, facing, area (sq.ft), status (`available`, `reserved`, `sold`, `blocked`, `amenity`), SVG geometry (`polygon`, `path`, or `rect`). |
| `LocationProfile` / `LocationLandmark` | `location_landmarks` | Coordinates, category (`connectivity`, `employment`, `education`, `healthcare`, `retail`, `growth-driver`), distance & drive time. |
| `LeadSubmission` | `leads` | Enquiry submissions linked to optional project and masterplan unit, consent flag, source, pipeline status. |
| `MediaAsset` | `media_assets` | Normalized image, video, document, and SVG metadata stored in Supabase Storage buckets. |
| `CmsRole` / `PublishState` | `user_roles` | RBAC roles (`owner`, `admin`, `editor`, `sales`) and publishing states (`draft`, `in_review`, `published`, `archived`). |

## Demo Data Policy

- Records created during development/demo stages carry `isDemoData?: boolean`.
- UI components must never hardcode project-specific strings; all content flows through typed props/repositories.
