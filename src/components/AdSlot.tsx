import { useEffect, useRef, useState } from 'react';
import { adsenseClient, getConsent, loadAdSense, onConsentChange } from '../lib/consent';

declare global { interface Window { adsbygoogle?: unknown[] } }

/**
 * One AdSense unit (DESIGN.md §9). Renders the `fv-ad` box only when VITE_ADSENSE_CLIENT is set
 * AND the visitor allowed advertising cookies. Otherwise an empty placeholder that takes no space.
 * Business rule: only use this on the dashboard, the response summary and the thank-you screen.
 * `id` is the AdSense ad unit id (data-ad-slot).
 */
export function AdSlot({ id, maxWidth, className = '' }: { id: string; maxWidth?: number; className?: string }) {
  const client = adsenseClient();
  const [allowed, setAllowed] = useState(() => !!getConsent()?.advertising);
  const pushed = useRef(false);

  useEffect(() => onConsentChange((c) => setAllowed(!!c?.advertising)), []);

  const active = Boolean(client && allowed && id);
  useEffect(() => {
    if (!active || pushed.current) return;
    loadAdSense();
    pushed.current = true;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* ad blockers */ }
  }, [active]);

  if (!active) return <div className="fv-ad fv-ad--empty" aria-hidden />;
  return (
    <aside className={`fv-ad ${className}`} style={maxWidth ? { maxWidth, width: '100%' } : undefined} aria-label="Advertisement">
      <span className="fv-ad__label">Advertisement</span>
      <div className="fv-ad__unit" style={{ minHeight: 250 }}>
        <ins className="adsbygoogle" style={{ display: 'block', width: '100%' }} data-ad-client={client} data-ad-slot={id} data-ad-format="auto" data-full-width-responsive="true" />
      </div>
    </aside>
  );
}

/** True when an ad would actually show (client id, slot id and consent), so layouts can skip empty columns. */
export function useAdActive(id: string): boolean {
  const [allowed, setAllowed] = useState(() => !!getConsent()?.advertising);
  useEffect(() => onConsentChange((c) => setAllowed(!!c?.advertising)), []);
  return Boolean(adsenseClient() && allowed && id);
}

export const AD_SLOTS = {
  dashboard: (import.meta.env.VITE_ADSENSE_SLOT_DASHBOARD as string | undefined) || '',
  summary: (import.meta.env.VITE_ADSENSE_SLOT_SUMMARY as string | undefined) || '',
  thankyou: (import.meta.env.VITE_ADSENSE_SLOT_THANKYOU as string | undefined) || '',
};
