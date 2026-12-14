/**
 * Spam protection that runs in the browser (DESIGN.md §7.8):
 * - a honeypot field that people never see, but bots fill in;
 * - a minimum time between opening the form and submitting;
 * - a per-browser throttle (no more than a few submits per form in a short time).
 * The database adds its own limit (30 responses per form per minute), see supabase/schema.sql.
 */
export const MIN_SECONDS_TO_SUBMIT = 3;
const THROTTLE_WINDOW_MS = 60_000;
const THROTTLE_MAX = 3;
const key = (formId: string) => `formivo.submits.${formId}`;

export type SpamCheck = 'ok' | 'honeypot' | 'too_fast' | 'throttled';

export function checkSpam(formId: string, honeypot: string, startedAt: number): SpamCheck {
  if (honeypot.trim() !== '') return 'honeypot';
  if (Date.now() - startedAt < MIN_SECONDS_TO_SUBMIT * 1000) return 'too_fast';
  try {
    const recent = (JSON.parse(localStorage.getItem(key(formId)) || '[]') as number[]).filter((t) => Date.now() - t < THROTTLE_WINDOW_MS);
    if (recent.length >= THROTTLE_MAX) return 'throttled';
  } catch { /* ignore */ }
  return 'ok';
}

export function recordSubmit(formId: string) {
  try {
    const recent = (JSON.parse(localStorage.getItem(key(formId)) || '[]') as number[]).filter((t) => Date.now() - t < THROTTLE_WINDOW_MS);
    recent.push(Date.now());
    localStorage.setItem(key(formId), JSON.stringify(recent));
  } catch { /* ignore */ }
}

/** One response per browser (a localStorage flag, as the form setting describes). */
const answeredKey = (formId: string) => `formivo.answered.${formId}`;
export const hasAnswered = (formId: string) => { try { return localStorage.getItem(answeredKey(formId)) === '1'; } catch { return false; } };
export const markAnswered = (formId: string) => { try { localStorage.setItem(answeredKey(formId), '1'); } catch { /* ignore */ } };

export const SPAM_MESSAGE = 'That was quick! Please wait a moment and submit again.';
