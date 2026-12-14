import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getConsent, loadAdSense, onOpenCookieSettings, setConsent } from '../lib/consent';
import { Dialog } from './ui/Dialog';
import { Switch } from './ui/Field';

/**
 * Cookie banner (DESIGN.md §10). Bottom-right floating sheet (full width on mobile).
 * "Only necessary", "Choose" and "Accept all" are the same size. "Choose" opens a dialog.
 * `enabled` lets the public form show it only on the thank-you screen.
 */
export function CookieBanner({ enabled = true }: { enabled?: boolean }) {
  const [show, setShow] = useState(() => getConsent() === null);
  const [choosing, setChoosing] = useState(false);
  const [ads, setAds] = useState(() => !!getConsent()?.advertising);

  useEffect(() => { loadAdSense(); }, []);
  useEffect(() => onOpenCookieSettings(() => { setAds(!!getConsent()?.advertising); setChoosing(true); }), []);

  const decide = (advertising: boolean) => { setConsent(advertising); setShow(false); setChoosing(false); };

  return (
    <>
      {show && enabled && !choosing && (
        <section className="fv-cookie" aria-labelledby="cookie-title" role="region">
          <h2 id="cookie-title">Cookies on Formivo</h2>
          <p>We use necessary cookies to make forms work. With your OK we also show an ad from Google AdSense, which keeps Formivo free. <Link to="/privacy">Privacy policy</Link></p>
          <div className="fv-cookie__actions">
            <button type="button" className="fv-btn fv-btn--secondary" onClick={() => decide(false)}>Only necessary</button>
            <button type="button" className="fv-btn fv-btn--secondary" onClick={() => { setAds(false); setChoosing(true); }}>Choose</button>
            <button type="button" className="fv-btn fv-btn--primary" onClick={() => decide(true)}>Accept all</button>
          </div>
        </section>
      )}
      <Dialog open={choosing} onClose={() => setChoosing(false)} title="Choose what to allow"
        actions={<>
          <button type="button" className="fv-btn fv-btn--ghost" onClick={() => setChoosing(false)}>Cancel</button>
          <button type="button" className="fv-btn fv-btn--primary" onClick={() => decide(ads)}>Save choices</button>
        </>}>
        <div className="grid gap-5">
          <div className="grid gap-1">
            <label className="fv-switch" htmlFor="ck-necessary"><input id="ck-necessary" type="checkbox" role="switch" checked disabled aria-disabled="true" readOnly /><span>Necessary</span></label>
            <p className="small m-0 pl-14 text-ink-muted">Keeps you logged in and remembers this choice. Always on.</p>
          </div>
          <div className="grid gap-1">
            <Switch checked={ads} onChange={setAds} id="ck-ads">Advertising</Switch>
            <p className="small m-0 pl-14 text-ink-muted">Lets Google AdSense show ads and use cookies for them. Ads keep Formivo free.</p>
          </div>
        </div>
      </Dialog>
    </>
  );
}
