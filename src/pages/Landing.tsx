import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import { FormRenderer } from '../components/runtime/FormRenderer';
import { FieldStack, coloursOf } from '../components/ui/FieldStack';
import { QUESTION_TYPES } from '../lib/questionTypes';
import { TEMPLATES, demoDoc } from '../lib/templates';
import { openCookieSettings } from '../lib/consent';
import { useAuth } from '../hooks/useAuth';
import fieldTile from '../assets/patterns/pattern-field-tile.svg';
import fieldTileInk from '../assets/patterns/pattern-field-tile-ink.svg';
import ripple from '../assets/patterns/pattern-ripple.svg';

/** Landing page `/` (DESIGN.md §7.2, screen 01). No ads here. */
export default function Landing() {
  const { user } = useAuth();
  const demoRef = useRef<HTMLDivElement>(null);
  const demo = useMemo(() => {
    const d = demoDoc();
    // The demo sits on a white card inside the pattern frame (screen 01).
    d.theme = { ...d.theme, preset: 'custom', background: '#FFFFFF' };
    return d;
  }, []);
  const templateStacks = useMemo(() => Object.fromEntries(TEMPLATES.map((t) => [t.id, coloursOf(t.build().questions)])), []);

  const tryDemo = () => {
    demoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => demoRef.current?.querySelector<HTMLElement>('input, button.fv-option, [data-choice-list] button')?.focus({ preventScroll: true }), 400);
  };

  const signUp = user ? { to: '/forms', label: 'Go to your forms' } : { to: '/signup', label: 'Sign up free' };

  return (
    <div className="bg-canvas">
      {/* 1. Header */}
      <header className="mx-auto flex h-[72px] max-w-app items-center gap-2 px-5 md:px-8">
        <Logo />
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
          <a href="#templates" className="fv-btn fv-btn--ghost fv-btn--sm hidden sm:inline-flex">Templates</a>
          <a href="#free" className="fv-btn fv-btn--ghost fv-btn--sm hidden sm:inline-flex">How it's free</a>
          {!user && <Link to="/login" className="fv-btn fv-btn--ghost fv-btn--sm">Log in</Link>}
          <Link to={signUp.to} className="fv-btn fv-btn--primary fv-btn--sm">{signUp.label}</Link>
        </nav>
      </header>

      <main>
        {/* 2. Hero */}
        <section className="mx-auto grid max-w-app items-center gap-12 px-5 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="grid gap-6">
            <h1 className="display-xl display-xl--hero m-0 max-w-[7ch]">Forms people finish.</h1>
            <p className="body-l m-0 max-w-[30rem] text-ink-muted">
              Build forms and surveys one question at a time. Unlimited forms, unlimited responses, every question type. Free, for good.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={signUp.to} className="fv-btn fv-btn--primary">{signUp.label}</Link>
              <button type="button" className="fv-btn fv-btn--secondary" onClick={tryDemo}>Try the demo</button>
            </div>
            <p className="caption m-0 text-ink-muted">No card, no trial, no response limit.</p>
          </div>
          <div ref={demoRef} className="rounded-sheet p-5 sm:p-10" style={{ backgroundImage: `url("${fieldTile}")`, backgroundSize: '240px auto' }}>
            <div className="overflow-hidden rounded-card border border-line shadow-float" style={{ height: 440 }} aria-label="Demo form you can try">
              <FormRenderer doc={demo} mode="demo" embedded hideMadeWith phone />
            </div>
          </div>
        </section>

        {/* 3. Question types */}
        <section className="bg-surface">
          <div className="mx-auto grid max-w-app gap-6 px-5 py-16 md:px-8 md:py-24">
            <h2 className="display-l m-0 max-w-[14ch]">Every question type, in colour</h2>
            <p className="body-l m-0 max-w-[36rem] text-ink-muted">Fifteen question types, each with its own colour, so a long form still reads at a glance.</p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {QUESTION_TYPES.map((t) => (
                <li key={t.type} className={`fv-chip fv-chip--${t.colour}`}><t.icon strokeWidth={1.75} aria-hidden />{t.label}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4. Comparison */}
        <section>
          <div className="mx-auto grid max-w-app items-start gap-10 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[1fr_1.15fr]">
            <div className="grid gap-4">
              <h2 className="display-l m-0">What typical paid form builders charge for, free here</h2>
              <p className="body-l m-0 text-ink-muted">The features that usually sit behind a monthly plan are simply part of Formivo.</p>
            </div>
            <div className="fv-card overflow-x-auto p-0">
              <table className="w-full border-collapse text-left text-small">
                <caption className="sr-only">Formivo compared with typical paid form builders</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="px-6 py-4 font-semibold">Feature</th>
                    <th scope="col" className="px-3 py-4 font-semibold">Typical paid form builders</th>
                    <th scope="col" className="px-6 py-4 font-semibold">Formivo</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Responses per month', 'Capped on lower plans', 'Unlimited'],
                    ['Number of forms', 'Limited on free plans', 'Unlimited'],
                    ['Logic jumps', 'Paid plans', 'Free'],
                    ['File uploads', 'Paid plans', 'Free, up to 5 MB each'],
                    ['Themes and fonts', 'A few on free plans', '9 presets, 8 fonts, custom colours'],
                    ['CSV export', 'Often paid', 'Free'],
                  ].map(([f, them, us]) => (
                    <tr key={f} className="border-b border-line last:border-0">
                      <th scope="row" className="px-6 py-4 font-medium">{f}</th>
                      <td className="px-3 py-4 text-ink-muted">{them}</td>
                      <td className="px-6 py-4 font-semibold text-green-deep">{us}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 5. Three steps */}
        <section className="bg-surface">
          <div className="mx-auto grid max-w-app gap-10 px-5 py-16 md:px-8 md:py-24">
            <h2 className="display-l m-0">Three steps to your first answers</h2>
            <ol className="m-0 grid list-none gap-8 p-0 md:grid-cols-3">
              {[
                { c: 'blue', t: 'Build', d: 'Add questions, drag them in order, set logic jumps and pick a theme. Every change saves as you go.' },
                { c: 'violet', t: 'Share', d: 'Copy the link, download a QR code or embed the form on your website.' },
                { c: 'green', t: 'Read the answers', d: 'See charts per question, open single responses and export everything to CSV.' },
              ].map((s, i) => (
                <li key={s.t} className="grid content-start gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-pill font-display text-heading font-bold" style={{ background: `var(--${s.c})`, color: `var(--on-${s.c})` }}>{i + 1}</span>
                  <h3 className="title m-0">{s.t}</h3>
                  <p className="body m-0 text-ink-muted">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. Templates */}
        <section id="templates" className="scroll-mt-4">
          <div className="mx-auto grid max-w-app gap-10 px-5 py-16 md:px-8 md:py-24">
            <h2 className="display-l m-0">Start from a template</h2>
            <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATES.map((t) => (
                <li key={t.id}>
                  <Link to={user ? `/forms?template=${t.id}` : `/signup?template=${t.id}`} className="fv-formcard" style={{ minHeight: 0 }}>
                    <FieldStack colours={templateStacks[t.id]} />
                    <div className="grid gap-1">
                      <h3 className="fv-formcard__title">{t.name}</h3>
                      <p className="small m-0 text-ink-muted">{t.description}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 7. How Formivo stays free */}
        <section id="free" className="scroll-mt-4 bg-surface">
          <div className="mx-auto grid max-w-app items-center gap-10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-24">
            <div className="aspect-[3/2] overflow-hidden rounded-card" aria-hidden style={{ backgroundImage: `url("${ripple}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
            <div className="grid gap-4">
              <h2 className="display-l m-0">How Formivo stays free</h2>
              <p className="body-l m-0 text-ink-muted">
                Ads pay for it. You'll see one on your dashboard and on your response summary. The people answering your form see one only after they submit, on the thank-you screen. Never while they are filling it in.
              </p>
              <p className="body-l m-0 text-ink-muted">Ad cookies load only if you say yes.</p>
            </div>
          </div>
        </section>

        {/* 8. CTA band */}
        <section className="bg-ink" style={{ backgroundImage: `url("${fieldTileInk}")`, backgroundSize: '240px auto' }}>
          <div className="mx-auto max-w-app px-5 py-16 md:px-8 md:py-20">
            <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-center gap-6 rounded-sheet bg-ink px-6 py-8 text-center md:justify-between md:text-left">
              <h2 className="display-l m-0 text-ink-inverse">Make your first form in two minutes.</h2>
              <Link to={signUp.to} className="fv-btn" style={{ background: 'var(--sun)', color: 'var(--on-sun)' }}>{signUp.label}</Link>
            </div>
          </div>
        </section>
      </main>

      {/* 9. Footer */}
      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-app flex-wrap items-center gap-4 px-5 py-8 md:px-8">
      <Logo height={24} />
      <nav aria-label="Legal" className="ml-auto flex flex-wrap gap-4 text-small">
        <Link to="/privacy" className="underline text-ink-muted hover:text-ink">Privacy policy</Link>
        <Link to="/terms" className="underline text-ink-muted hover:text-ink">Terms</Link>
        <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-small text-ink-muted underline hover:text-ink" onClick={openCookieSettings}>Cookie settings</button>
      </nav>
    </footer>
  );
}
