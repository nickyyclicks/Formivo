import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { PublicForm as PF } from '../types/form';
import { getPublicForm, submitResponse, trackEvent, uploadAnswerFile } from '../lib/formsApi';
import { supabaseConfigured } from '../lib/supabase';
import { hasAnswered, markAnswered } from '../lib/spam';
import { loadFont, themeBackground, themeIsDarkish, themeVars, defaultTheme } from '../lib/themes';
import { FormRenderer } from '../components/runtime/FormRenderer';
import { MadeWith } from '../components/MadeWith';
import { Skel } from '../components/ui/Skeleton';
import { SetupNotice } from '../components/SetupNotice';

/** Public form `/f/:slug` (DESIGN.md §7.8). Full screen in the form theme. No app chrome, no ads before submit. */
export default function PublicForm() {
  const { slug = '' } = useParams();
  const [form, setForm] = useState<PF | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'notfound' | 'error'>('loading');

  const load = useCallback(async () => {
    setState('loading');
    try {
      const f = await getPublicForm(slug);
      if (!f) { setState('notfound'); return; }
      setForm(f); setState('ready');
      if (f.is_open) trackEvent(f.id, 'view').catch(() => undefined);
    } catch { setState('error'); }
  }, [slug]);
  useEffect(() => { if (supabaseConfigured) load(); }, [load]);

  // Title and social tags for this form (crawlers that run JavaScript pick these up).
  useEffect(() => {
    if (!form) return;
    const title = form.doc.title || form.title;
    const desc = form.doc.welcome.description || 'Fill in this form. It only takes a few minutes.';
    document.title = `${title} · Formivo`;
    setMeta('og:title', title); setMeta('twitter:title', title);
    setMeta('og:description', desc); setMeta('twitter:description', desc);
    setMeta('description', desc, 'name');
    setMeta('og:url', window.location.href);
    return () => { document.title = 'Formivo: free forms people finish'; };
  }, [form]);

  if (!supabaseConfigured) return <SetupNotice />;

  if (state === 'loading') {
    return (
      <div className="fv-public grid min-h-screen place-items-center px-6" aria-busy="true">
        <div className="grid w-full max-w-form-one gap-4"><Skel style={{ height: 34, width: '70%' }} /><Skel style={{ height: 56 }} /><Skel style={{ height: 56 }} /><Skel style={{ height: 44, width: 96, borderRadius: 999 }} /></div>
      </div>
    );
  }

  if (state === 'notfound' || state === 'error' || !form) {
    return (
      <Notice title={state === 'error' ? "This form didn't load" : "We can't find this form"}
        text={state === 'error' ? 'Check your connection and try again.' : 'The link may be wrong, or the form was removed.'}
        action={state === 'error' ? <button type="button" className="fv-btn fv-btn--accent" onClick={load}>Try again</button> : undefined} />
    );
  }

  const { doc } = form;
  if (!form.is_open) {
    // Published but not open means the close date passed or the response limit was reached.
    const dateClosed = !!doc.settings.closeAt && new Date(doc.settings.closeAt).getTime() <= Date.now();
    const limit = form.status === 'published' && !dateClosed;
    return <Notice themed={form} title={limit ? 'This form is full' : 'This form is closed'}
      text={doc.settings.closedMessage || (limit ? "It isn't taking new answers anymore. Thanks for your interest." : 'It stopped taking answers. Thanks for your interest.')} />;
  }
  if (doc.settings.onePerBrowser && hasAnswered(form.id)) {
    return <Notice themed={form} title="You've already filled in this form. Thanks!" text="Your answers are in. You can close this page." />;
  }

  return (
    <FormRenderer doc={doc} mode="live" formId={form.id} slug={form.slug}
      onStart={() => trackEvent(form.id, 'start').catch(() => undefined)}
      upload={(file) => uploadAnswerFile(form.id, file)}
      onSubmit={async (answers, ms) => {
        await submitResponse(form.id, answers, ms);
        if (doc.settings.onePerBrowser) markAnswered(form.id);
      }} />
  );
}

/** Centred empty state in the form's theme (or the default theme). */
function Notice({ themed, title, text, action }: { themed?: PF; title: string; text: string; action?: React.ReactNode }) {
  const theme = themed?.doc.theme ?? defaultTheme();
  useEffect(() => { loadFont(theme.font); }, [theme.font]);
  return (
    <div className="fv-root fv-public grid min-h-screen place-items-center px-6" style={{ ...themeVars(theme), ...themeBackground(theme) }}>
      <main className="fv-empty max-w-form-one">
        <h1 className="display-m m-0" style={{ fontFamily: 'var(--font-display)' }}>{title}</h1>
        <p className="body-l m-0 whitespace-pre-line text-ink-muted">{text}</p>
        {action}
        <MadeWith slug={themed?.slug} onDark={themeIsDarkish(theme)} />
      </main>
    </div>
  );
}

function setMeta(key: string, value: string, attr: 'property' | 'name' = key.startsWith('og:') ? 'property' : 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.content = value;
}
