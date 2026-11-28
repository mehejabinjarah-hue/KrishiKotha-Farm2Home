export interface ServerEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
  isConfigured: boolean;
}

export function getServerEnv(): ServerEnv {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();

  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  const looksLikePlaceholder =
    supabaseUrl.includes('YOUR-PROJECT-REF') ||
    supabaseUrl.includes('YOUR_PROJECT_REF') ||
    supabaseAnonKey.includes('YOUR_SUPABASE_ANON');

  const isConfigured =
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    supabaseUrl.startsWith('https://') &&
    !looksLikePlaceholder;

  return {
    supabaseUrl,
    supabaseAnonKey,
    isConfigured,
  };
}
