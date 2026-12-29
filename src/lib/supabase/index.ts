import type { CompanyProfile, LocationProfile, MasterplanDocument, ProjectRecord } from '@/types';

/**
 * Repository contracts decouple UI components from data transport.
 * Phase 0 defines the interfaces; demo and Supabase implementations plug in later.
 */
export interface RealEstateRepository {
  getCompanyProfile(): Promise<CompanyProfile>;
  listProjects(options?: { publishedOnly?: boolean }): Promise<readonly ProjectRecord[]>;
  getProjectBySlug(slug: string): Promise<ProjectRecord | null>;
  getMasterplanByProjectId(projectId: string): Promise<MasterplanDocument | null>;
  getLocationByProjectId(projectId: string): Promise<LocationProfile | null>;
}

export { getSupabaseReadiness } from './config';
export type { SupabaseReadiness } from './config';
export { SUPABASE_BUCKETS, SUPABASE_TABLES } from './schema';
export type { SupabaseBucketName, SupabaseTableName } from './schema';
