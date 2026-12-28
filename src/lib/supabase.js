// The Supabase client is only needed for Google/LinkedIn sign-in, so it loads on demand
// instead of being part of every page download.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://uwvsppdhrhlatsgjmmpv.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientPromise = null;

/** Resolves to the Supabase client, or null when social sign-in isn't configured. */
export function getSupabase() {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: false,
      },
    }),
  );
  return clientPromise;
}
