export type AppEnvironment = 'development' | 'staging' | 'production';

export interface AppEnvConfig {
  readonly appName: string;
  readonly appEnv: AppEnvironment;
  readonly siteUrl: string;
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
  readonly isSupabaseConfigured: boolean;
  readonly dataSource: 'demo' | 'supabase';
}

function normalizeEnv(value: string | undefined): AppEnvironment {
  if (value === 'production' || value === 'staging' || value === 'development') {
    return value;
  }
  return import.meta.env.PROD ? 'production' : 'development';
}

function readOptional(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

const supabaseUrl = readOptional(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = readOptional(import.meta.env.VITE_SUPABASE_ANON_KEY);
const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const appEnv: AppEnvConfig = {
  appName: readOptional(import.meta.env.VITE_APP_NAME) || 'Meraki Prop Solutions',
  appEnv: normalizeEnv(import.meta.env.VITE_APP_ENV),
  siteUrl: readOptional(import.meta.env.VITE_SITE_URL) || 'http://localhost:5173',
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured,
  // Phase 0 runs exclusively in local foundation/demo mode without a live backend connection.
  dataSource: isSupabaseConfigured ? 'supabase' : 'demo',
};
