/** App theme: System, Light or Dark (DESIGN.md §1.6). Stored locally and on the profile. */
export type ThemePref = 'system' | 'light' | 'dark';
const KEY = 'formivo.theme';

export function getThemePref(): ThemePref {
  try { return (localStorage.getItem(KEY) as ThemePref) || 'system'; } catch { return 'system'; }
}

export function applyThemePref(pref: ThemePref) {
  try { localStorage.setItem(KEY, pref); } catch { /* ignore */ }
  const root = document.documentElement;
  if (pref === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', pref);
}

/** Is the app currently showing dark colours? */
export function isAppDark(): boolean {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr) return attr === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
