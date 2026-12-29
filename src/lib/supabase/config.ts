import { appEnv } from '@/config/env';

export interface SupabaseReadiness {
  readonly configured: boolean;
  readonly activeSource: 'demo' | 'supabase';
  readonly requiredEnvKeys: readonly string[];
  readonly notes: string;
}

/**
 * Phase 0 stub describing Supabase connection readiness.
 * The `@supabase/supabase-js` SDK will be installed when live persistence is enabled.
 */
export function getSupabaseReadiness(): SupabaseReadiness {
  return {
    configured: appEnv.isSupabaseConfigured,
    activeSource: appEnv.dataSource,
    requiredEnvKeys: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
    notes: appEnv.isSupabaseConfigured
      ? 'Environment variables detected. Live client adapter activates in Phase 4.'
      : 'Running in local demo mode. No live backend connection is established.',
  };
}
