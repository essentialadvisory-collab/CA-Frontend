import { isSupabaseConfigured, getSupabase } from './supabase';

// LinkedIn sign-in must also be enabled in Supabase (provider "LinkedIn (OIDC)").
export const LINKEDIN_ENABLED = import.meta.env.VITE_ENABLE_LINKEDIN === 'true';

/**
 * Prove ownership of a LinkedIn account for the trust badge: the user signs in with
 * LinkedIn, /auth/callback sends that sign-in to the API, then returns to `returnPath`.
 * The user's RightPro session is untouched.
 */
export async function startLinkedInConnect(returnPath) {
  const supabase = LINKEDIN_ENABLED && isSupabaseConfigured ? await getSupabase() : null;
  if (!supabase) {
    throw new Error('LinkedIn verification is not available yet.');
  }
  localStorage.setItem('rightpro_oauth_intent', 'link_linkedin');
  localStorage.setItem('rightpro_oauth_next', returnPath);
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'linkedin_oidc',
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) {
    localStorage.removeItem('rightpro_oauth_intent');
    throw error;
  }
}
