/**
 * Planned Supabase PostgreSQL tables and Storage buckets.
 * Keeping identifiers centralized avoids string drift when repositories are implemented.
 */
export const SUPABASE_TABLES = {
  companies: 'companies',
  projects: 'projects',
  projectAmenities: 'project_amenities',
  projectSpecifications: 'project_specifications',
  masterplans: 'masterplans',
  masterplanUnits: 'masterplan_units',
  locationLandmarks: 'location_landmarks',
  leads: 'leads',
  mediaAssets: 'media_assets',
  userRoles: 'user_roles',
} as const;

export const SUPABASE_BUCKETS = {
  projectMedia: 'project-media',
  brochures: 'project-brochures',
  masterplans: 'masterplan-assets',
} as const;

export type SupabaseTableName = (typeof SUPABASE_TABLES)[keyof typeof SUPABASE_TABLES];
export type SupabaseBucketName = (typeof SUPABASE_BUCKETS)[keyof typeof SUPABASE_BUCKETS];
