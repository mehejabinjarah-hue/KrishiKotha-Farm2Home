import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getServerEnv } from './env.js';

export function createAnonClient(): SupabaseClient {
  const env = getServerEnv();
  if (!env.isConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Per-request Supabase client bound to the caller's verified JWT.
 * By passing the Bearer token, PostgreSQL Row Level Security (auth.uid())
 * enforces per-user isolation without needing any service_role key.
 */
export function createUserClient(accessToken: string): SupabaseClient {
  const env = getServerEnv();
  if (!env.isConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
