import { useEffect, useState } from 'react';
import type { FormTheme, ThankYouScreen } from '../../types/form';
import { themeIsDarkish } from '../../lib/themes';
import { MadeWith } from '../MadeWith';
import { AdSlot, AD_SLOTS } from '../AdSlot';
import { CookieBanner } from '../CookieBanner';
import ripple from '../../assets/patterns/pattern-ripple.svg';
import type { RendererMode } from './FormRenderer';

/**
 * Thank-you screen (DESIGN.md §7.8): ripple header (or the creator's background image), the message,
 * an optional redirect countdown, Made with Formivo, then one ad (after consent). The cookie banner
 * appears on a public form only here.
 */
export function ThankYou({ screen, theme, mode, slug, embedded }: { screen: ThankYouScreen; theme: FormTheme; mode: RendererMode; slug?: string; embedded?: boolean }) {
  const url = safeUrl(screen.redirectUrl);
  const [left, setLeft] = useState(5);

  useEffect(() => {
    if (!url || mode !== 'live') return;
    const t = window.setInterval(() => setLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [url, mode]);
  useEffect(() => { if (url && mode === 'live' && left <= 0) window.location.href = url; }, [left, url, mode]);

  const live = mode === 'live';
  return (
    <div className="fv-q-in">
      {/* The creator's background image already fills the page, so the ripple only shows without one. */}
      {!theme.backgroundImage && (
        <div className="h-[180px] w-full overflow-hidden md:h-[240px]" aria-hidden
          style={{ backgroundImage: `url("${ripple}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
      )}
      <main className={`mx-auto grid max-w-form-one gap-4 px-6 ${theme.backgroundImage ? 'py-24' : 'py-10'}`}>
        <h1 className="display-m m-0" style={{ fontFamily: 'var(--font-display)' }}>{screen.title || 'Thanks for your answers'}</h1>
        {screen.description && <p className="body-l m-0 whitespace-pre-line text-ink-muted">{screen.description}</p>}
        {url && (
          <p className="small m-0 text-ink-muted" aria-live="polite">
            {live ? <>Taking you back in {Math.max(left, 0)}… <a href={url} style={{ color: 'var(--ink)' }} className="underline">Go now</a></> : <>Then people go to {url}</>}
          </p>
        )}
        <div className="flex justify-center sm:justify-start">
          {mode !== 'demo' && <MadeWith slug={slug} onDark={themeIsDarkish(theme)} />}
        </div>
        {live && (
          <div className="mt-4 flex justify-center sm:justify-start">
            <AdSlot id={AD_SLOTS.thankyou} maxWidth={336} />
          </div>
        )}
      </main>
      {live && !embedded && <CookieBanner enabled />}
    </div>
  );
}

function safeUrl(u: string): string {
  if (!u?.trim()) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
  } catch { return ''; }
}
