import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** False when the .env values are missing; the app then shows a setup message instead of crashing. */
export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
});

/** Public address of the site, for share links. Falls back to the current address. */
export const siteUrl = () => {
  let u = ((import.meta.env.VITE_SITE_URL as string | undefined) || '').trim();
  if (!u) return window.location.origin;
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  return u.replace(/\/+$/, '');
};
export const publicFormUrl = (slug: string) => `${siteUrl()}/f/${slug}`;

/** Turn Supabase / network errors into a calm sentence that says what to do. */
export function friendlyError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e ?? '');
  if (/failed to fetch|network/i.test(msg)) return "Couldn't reach the server. Check your connection and try again.";
  if (/invalid login credentials/i.test(msg)) return 'That email and password don\'t match. Try again or reset your password.';
  if (/email not confirmed/i.test(msg)) return 'Confirm your email first. Check your inbox for the link.';
  if (/already registered|already exists/i.test(msg)) return 'There is already an account with this email. Log in instead.';
  if (/password should be at least/i.test(msg)) return 'Use at least 8 characters for your password.';
  if (/rate limit|too many/i.test(msg)) return 'Too many tries in a short time. Wait a minute and try again.';
  if (/row-level security|violates/i.test(msg)) return "This form isn't accepting answers right now.";
  return msg || 'Something went wrong. Try again.';
}
