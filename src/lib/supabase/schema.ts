/**
 * Planned Supabase PostgreSQL tables and Storage buckets.
 * Keeping identifiers centralized avoids string drift when repositories are implemented.
 */
export const SUPABASE_TABLES = {
  companySettings: 'company_settings',
  projects: 'projects',
  connectivityMaps: 'connectivity_maps',
  connectivityDestinations: 'connectivity_destinations',
  connectivityRoutes: 'connectivity_routes',
  projectDocuments: 'project_documents',
  mediaAssets: 'media_assets',
  enquiries: 'enquiries',
  documentDownloads: 'document_downloads',
  auditEvents: 'audit_events',
} as const;

export const SUPABASE_BUCKETS = {
  publicMedia: 'meraki-public-media',
  privateDocs: 'meraki-private-docs',
} as const;

export type SupabaseTableName = (typeof SUPABASE_TABLES)[keyof typeof SUPABASE_TABLES];
export type SupabaseBucketName = (typeof SUPABASE_BUCKETS)[keyof typeof SUPABASE_BUCKETS];
