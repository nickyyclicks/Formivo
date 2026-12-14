/**
 * Cookie consent (GDPR). The choice is stored in localStorage. AdSense loads only
 * after the visitor allows advertising cookies.
 */
export interface Consent { necessary: true; advertising: boolean; decidedAt: string }

const KEY = 'formivo.consent.v1';
type Listener = (c: Consent | null) => void;
const listeners = new Set<Listener>();
const openListeners = new Set<() => void>();

export function getConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch { return null; }
}

export function setConsent(advertising: boolean) {
  const c: Consent = { necessary: true, advertising, decidedAt: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode: keep for this visit only */ }
  if (advertising) loadAdSense();
  listeners.forEach((l) => l(c));
}

export function onConsentChange(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; }

/** "Cookie settings" links call this to show the banner again. */
export function openCookieSettings() { openListeners.forEach((l) => l()); }
export function onOpenCookieSettings(l: () => void) { openListeners.add(l); return () => { openListeners.delete(l); }; }

export const adsenseClient = () => (import.meta.env.VITE_ADSENSE_CLIENT as string | undefined) || '';

let adsLoaded = false;
/** Add the AdSense script once, and only with consent. */
export function loadAdSense() {
  const client = adsenseClient();
  if (adsLoaded || !client || !getConsent()?.advertising) return;
  adsLoaded = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  s.crossOrigin = 'anonymous';
  document.head.appendChild(s);
}
