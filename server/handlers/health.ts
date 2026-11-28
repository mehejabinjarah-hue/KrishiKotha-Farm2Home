import type { HealthDTO } from '../../shared/types.js';
import { getServerEnv } from '../env.js';
import { createAnonClient } from '../supabase.js';

export async function handleHealth(): Promise<HealthDTO> {
  const env = getServerEnv();
  if (!env.isConfigured) {
    return {
      status: 'ok',
      mode: 'demo',
      supabaseConfigured: false,
      dbConnected: false,
      timestamp: new Date().toISOString(),
    };
  }

  try {
    const supabase = createAnonClient();
    const { error } = await supabase.from('categories').select('id').limit(1);
    return {
      status: error ? 'degraded' : 'ok',
      mode: 'supabase',
      supabaseConfigured: true,
      dbConnected: !error,
      timestamp: new Date().toISOString(),
    };
  } catch {
    return {
      status: 'degraded',
      mode: 'supabase',
      supabaseConfigured: true,
      dbConnected: false,
      timestamp: new Date().toISOString(),
    };
  }
}
