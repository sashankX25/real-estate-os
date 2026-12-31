-- Meraki Prop Solutions / RealEstateOS — Shared CMS & Connectivity Schema
-- Migration: 0001_meraki_cms_schema.sql
-- Safe to run against Supabase PostgreSQL (and vanilla PostgreSQL 16+ for automated tests).
-- Enforces:
--   1. Atomic Draft vs Published snapshots (unpublished edits never leak to public visitors).
--   2. Exactly ONE primary `site_location` pin per project via partial UNIQUE index.
--   3. Full ordered route waypoints, origin site reference, and previous-geometry recovery backup.
--   4. Strict Row Level Security (no direct anon writes or draft/lead/private-doc reads).

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Company Settings (draft + published)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.company_settings (
  id text PRIMARY KEY,
  draft_payload jsonb NOT NULL,
  published_payload jsonb,
  content_version integer NOT NULL DEFAULT 1,
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. Projects (draft_payload edited privately; published_payload + published_connectivity served publicly)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming', 'ongoing', 'ready', 'completed', 'archived')),
  publication_status text NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'unpublished', 'archived')),
  published boolean NOT NULL DEFAULT false,
  site_location_id text,
  draft_payload jsonb NOT NULL,
  published_payload jsonb,
  published_connectivity jsonb,
  content_version integer NOT NULL DEFAULT 1,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_public_listing
  ON public.projects (published, status, updated_at DESC);

-- ---------------------------------------------------------------------------
-- 3. Connectivity Maps (normalized artwork metadata & site anchor)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.connectivity_maps (
  project_id text PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  artwork_id text NOT NULL,
  name text NOT NULL,
  storage_bucket text,
  storage_path text,
  public_url text,
  mime_type text,
  file_size_bytes bigint,
  width integer NOT NULL DEFAULT 960 CHECK (width > 0),
  height integer NOT NULL DEFAULT 600 CHECK (height > 0),
  project_label text NOT NULL,
  site_location_id text,
  needs_site_selection boolean NOT NULL DEFAULT false,
  project_point_x double precision NOT NULL DEFAULT 0.46 CHECK (project_point_x >= 0 AND project_point_x <= 1),
  project_point_y double precision NOT NULL DEFAULT 0.52 CHECK (project_point_y >= 0 AND project_point_y <= 1),
  primary_corridor_label text,
  secondary_corridor_label text,
  ring_road_label text,
  show_regional_inset boolean NOT NULL DEFAULT true,
  is_demo_data boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 4. Connectivity Destinations (includes EXACTLY ONE primary `site_location` pin per project)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.connectivity_destinations (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  pin_type text NOT NULL DEFAULT 'destination'
    CHECK (pin_type IN ('site_location', 'destination')),
  name text NOT NULL,
  category text NOT NULL,
  description text,
  icon text NOT NULL DEFAULT 'map-pin',
  x double precision NOT NULL CHECK (x >= 0 AND x <= 1),
  y double precision NOT NULL CHECK (y >= 0 AND y <= 1),
  distance_km numeric(10, 2),
  drive_time_minutes integer,
  distance_verified boolean NOT NULL DEFAULT false,
  route_id text,
  is_demo_data boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Database-level guarantee: NEVER allow duplicate primary site-location records for one project.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_one_site_location_per_project
  ON public.connectivity_destinations (project_id)
  WHERE pin_type = 'site_location';

CREATE INDEX IF NOT EXISTS idx_connectivity_destinations_project
  ON public.connectivity_destinations (project_id, pin_type DESC, sort_order ASC);

-- ---------------------------------------------------------------------------
-- 5. Connectivity Routes (full ordered waypoints + origin site reference + recovery backup)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.connectivity_routes (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  destination_id text,
  origin_site_location_id text,
  waypoints jsonb NOT NULL DEFAULT '[]'::jsonb,
  previous_waypoints jsonb,
  needs_origin_review boolean NOT NULL DEFAULT false,
  origin_drift_distance double precision,
  smoothing text NOT NULL DEFAULT 'balanced'
    CHECK (smoothing IN ('sharp', 'balanced', 'smooth')),
  smoothing_scale numeric(4, 3) NOT NULL DEFAULT 1.000
    CHECK (smoothing_scale >= 0.200 AND smoothing_scale <= 1.000),
  color_token text DEFAULT 'copper',
  distance_km numeric(10, 2),
  drive_time_minutes integer,
  published boolean NOT NULL DEFAULT false,
  is_demo_data boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_connectivity_routes_project
  ON public.connectivity_routes (project_id, updated_at DESC);

-- ---------------------------------------------------------------------------
-- 6. Media Assets (metadata for Supabase Storage objects; private docs never carry public_url)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_assets (
  id text PRIMARY KEY,
  name text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('image', 'svg', 'document')),
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  width integer,
  height integer,
  folder text NOT NULL DEFAULT 'general',
  alt text NOT NULL DEFAULT '',
  focal_point text DEFAULT '50% 50%',
  storage_bucket text NOT NULL,
  storage_path text NOT NULL,
  public_url text,
  is_private boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 7. Project Documents (free / enquiry / otp gating; protected files live in private bucket)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_documents (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  doc_type text NOT NULL DEFAULT 'other',
  access_mode text NOT NULL DEFAULT 'enquiry'
    CHECK (access_mode IN ('free', 'enquiry', 'otp')),
  description text,
  media_id text REFERENCES public.media_assets(id) ON DELETE SET NULL,
  file_name text,
  mime_type text,
  file_size_bytes bigint,
  storage_bucket text,
  storage_path text,
  public_url text,
  is_private boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  is_demo_data boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_documents_project
  ON public.project_documents (project_id, sort_order ASC);

-- ---------------------------------------------------------------------------
-- 8. Enquiries & Document Download Logs (server-side capture, admin-only reads)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id text PRIMARY KEY,
  project_id text,
  project_name text,
  document_id text,
  document_title text,
  masterplan_unit_code text,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  message text,
  consent_accepted boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'corporate-contact',
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'site-visit', 'qualified', 'closed')),
  verification_status text NOT NULL DEFAULT 'none',
  remarks jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_created
  ON public.enquiries (created_at DESC);

CREATE TABLE IF NOT EXISTS public.document_downloads (
  id text PRIMARY KEY,
  document_id text NOT NULL,
  document_title text NOT NULL,
  project_id text NOT NULL,
  project_name text NOT NULL,
  lead_id text REFERENCES public.enquiries(id) ON DELETE SET NULL,
  full_name text,
  phone text,
  access_mode text NOT NULL,
  verification_status text NOT NULL,
  source text NOT NULL DEFAULT 'document-download',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_document_downloads_created
  ON public.document_downloads (created_at DESC);

-- ---------------------------------------------------------------------------
-- 9. Audit Log (tracks save_draft, publish, unpublish, migrate_local, seed)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_events (
  id text PRIMARY KEY,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  actor text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 10. Row Level Security — Deny direct anonymous table reads/writes by default.
--     Server-side Netlify Functions authenticate with service_role and enforce
--     admin cookie sessions on all mutations and allowlisted published payloads on reads.
-- ---------------------------------------------------------------------------
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connectivity_maps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connectivity_destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connectivity_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 11. Supabase Storage Buckets (skipped automatically on vanilla Postgres test containers)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('meraki-public-media', 'meraki-public-media', true)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO storage.buckets (id, name, public)
    VALUES ('meraki-private-docs', 'meraki-private-docs', false)
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

COMMIT;
