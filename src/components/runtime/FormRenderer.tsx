import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, CornerDownLeft } from 'lucide-react';
import type { AnswerValue, Answers, FileAnswer, FormDoc, Question } from '../../types/form';
import { computePath, estimateMinutes, isEmptyAnswer, nextTarget, otherKey, validateAnswer } from '../../lib/logic';
import { loadFont, themeBackground, themeIsDarkish, themeVars } from '../../lib/themes';
import { checkSpam, recordSubmit, SPAM_MESSAGE } from '../../lib/spam';
import { QuestionInput, visibleOptions } from './QuestionInput';
import { MadeWith } from '../MadeWith';
import { ThankYou } from './ThankYou';

export type RendererMode = 'live' | 'preview' | 'demo';

/** What the builder wants to show in its live preview. */
export type PreviewTarget = { kind: 'welcome' } | { kind: 'thankyou' } | { kind: 'question'; id: string } | null;

export interface FormRendererProps {
  doc: FormDoc;
  mode: RendererMode;
  formId?: string;
  slug?: string;
  /** Fill the container instead of the whole window (builder preview, landing demo) */
  embedded?: boolean;
  /** Builder: which screen to show */
  target?: PreviewTarget;
  /** Live: save the answers. Throw to show an error. */
  onSubmit?: (answers: Answers, durationMs: number) => Promise<void>;
  /** Live: first answer given (funnel "starts") */
  onStart?: () => void;
  upload?: (file: File) => Promise<FileAnswer>;
  /** Hide the "Made with Formivo" link (landing demo) */
  hideMadeWith?: boolean;
  /** Narrow phone frame in the builder preview */
  phone?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Screen = 'welcome' | 'questions' | 'thankyou';

/**
 * Renders a form the way respondents see it, in the form's own theme (DESIGN.md §7.8, §8).
 * Handles both display modes, logic jumps, validation, keyboard shortcuts and spam checks.
 */
export function FormRenderer(props: FormRendererProps) {
  const { doc, mode, embedded, target, onSubmit, onStart, upload, slug, phone } = props;
  const { theme, settings, welcome, thankYou } = doc;
  const questions = doc.questions;
  const oneAtATime = settings.displayMode === 'one';

  const [screen, setScreen] = useState<Screen>(welcome.enabled ? 'welcome' : 'questions');
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [override, setOverride] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const startedAt = useRef(Date.now());
  const started = useRef(false);
  const seed = useRef(Math.random().toString(36).slice(2)).current;
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useRef(`f${Math.random().toString(36).slice(2, 7)}`).current;

  useEffect(() => { loadFont(theme.font); }, [theme.font]);

  const path = useMemo(() => computePath(questions, answers), [questions, answers]);
  const current: Question | undefined = override ? questions.find((q) => q.id === override) : path[Math.min(idx, path.length - 1)];
  const position = current ? Math.max(0, path.findIndex((q) => q.id === current.id)) : 0;
  const total = Math.max(path.length, 1);
  // Only count real questions (not statements) for "3 of 5".
  const counted = path.filter((q) => q.type !== 'statement');
  const countedPos = current ? counted.findIndex((q) => q.id === current.id) : -1;

  // Builder preview: jump to the selected screen.
  useEffect(() => {
    if (!target) return;
    setSubmitError(null);
    if (target.kind === 'welcome') setScreen(welcome.enabled ? 'welcome' : 'questions');
    else if (target.kind === 'thankyou') setScreen('thankyou');
    else {
      setScreen('questions');
      const i = path.findIndex((q) => q.id === target.id);
      if (i >= 0) { setIdx(i); setOverride(null); } else setOverride(target.id);
      if (!oneAtATime) requestAnimationFrame(() => rootRef.current?.querySelector(`[data-q="${target.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target && JSON.stringify(target), welcome.enabled, oneAtATime]);

  const setAnswer = useCallback((id: string, v: AnswerValue) => {
    setAnswers((a) => ({ ...a, [id]: v }));
    setErrors((e) => { if (!e[id]) return e; const n = { ...e }; delete n[id]; return n; });
    setSubmitError(null);
    if (!started.current && !isEmptyAnswer(v)) { started.current = true; onStart?.(); }
  }, [onStart]);

  /** Validation including the "Other" text. */
  const check = useCallback((q: Question): string | null => {
    const base = validateAnswer(q, answers[q.id]);
    if (base) return base;
    const v = answers[q.id];
    const pickedOther = v === 'Other' || (Array.isArray(v) && v.includes('Other'));
    if (pickedOther && !String(answers[otherKey(q.id)] ?? '').trim()) return 'Type your other answer, or pick an option.';
    return null;
  }, [answers]);

  const finish = useCallback(async (finalAnswers: Answers) => {
    setSubmitError(null);
    if (mode !== 'live' || !onSubmit || !props.formId) { setScreen('thankyou'); return; }
    const spam = checkSpam(props.formId, honeypot, startedAt.current);
    if (spam === 'honeypot') { setScreen('thankyou'); return; } // quietly drop bots
    if (spam !== 'ok') { setSubmitError(SPAM_MESSAGE); return; }
    // Keep only answers to questions on the path, so skipped questions stay empty.
    const visible = new Set(computePath(questions, finalAnswers).map((q) => q.id));
    const clean: Answers = {};
    for (const [k, v] of Object.entries(finalAnswers)) {
      const qid = k.replace(/__other$/, '');
      if (visible.has(qid) && !isEmptyAnswer(v)) clean[k] = v;
    }
    setSubmitting(true);
    try {
      await onSubmit(clean, Date.now() - startedAt.current);
      recordSubmit(props.formId);
      setScreen('thankyou');
    } catch (e) {
      const msg = (e as Error)?.message ?? '';
      setSubmitError(/too many/i.test(msg) ? SPAM_MESSAGE : /accepting|security|violates/i.test(msg)
        ? "This form stopped taking answers. Your answers weren't sent." : "Couldn't send your answers. Check your connection and try again.");
    } finally { setSubmitting(false); }
  }, [mode, onSubmit, props.formId, honeypot, questions]);

  // ---------- one at a time ----------
  const goNext = useCallback(() => {
    if (!current) { finish(answers); return; }
    const err = check(current);
    if (err) { setErrors((e) => ({ ...e, [current.id]: err })); focusFirst(rootRef.current, true); return; }
    setDir('fwd');
    const t = nextTarget(current, answers[current.id]);
    if (override) {
      setOverride(null);
      const i = path.findIndex((q) => q.id === current.id);
      if (i >= 0) { setIdx(i + 1 < path.length ? i + 1 : i); return; }
      setIdx(0); return;
    }
    if (t === 'end' || position >= path.length - 1) { finish(answers); return; }
    setIdx(position + 1);
  }, [current, answers, check, finish, override, path, position]);

  const goPrev = useCallback(() => {
    setSubmitError(null);
    if (override) { setOverride(null); return; }
    if (position === 0) { if (welcome.enabled) setScreen('welcome'); return; }
    setDir('back');
    setIdx(position - 1);
  }, [override, position, welcome.enabled]);

  // Move focus to the new question so keyboard and screen reader users follow along.
  useEffect(() => {
    if (screen !== 'questions' || !oneAtATime) return;
    if (mode === 'preview') return;
    if (mode === 'demo' && !rootRef.current?.contains(document.activeElement)) return;
    focusFirst(rootRef.current, false);
  }, [current?.id, screen, oneAtATime, mode]);

  // Keyboard: Enter continues, A/B/C picks options, Y/N for yes/no (DESIGN.md §7.8).
  const onKey = useCallback((e: KeyboardEvent | React.KeyboardEvent) => {
    if (screen === 'welcome' && e.key === 'Enter' && !(e.target as HTMLElement).closest('button,a')) { e.preventDefault(); setScreen('questions'); return; }
    if (screen !== 'questions' || !oneAtATime || !current) return;
    const el = e.target as HTMLElement;
    const typing = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT';
    if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Enter on a picked answer (choice, star, scale) continues; other buttons and links do their own thing.
      const onAnswer = el.closest('[data-choice-list], [role="radiogroup"]');
      if ((el.tagName === 'BUTTON' && !onAnswer) || el.tagName === 'A') return;
      if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'file') return;
      e.preventDefault(); goNext(); return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    const k = e.key.toUpperCase();
    // Pressing the key clicks the option, so it behaves exactly like a tap (including moving on).
    const isYesNo = current.type === 'yes_no' && (k === 'Y' || k === 'N');
    if (isYesNo || current.type === 'multiple_choice' || current.type === 'checkboxes') {
      const opts = isYesNo ? ['Yes', 'No'] : visibleOptions(current, seed);
      const i = isYesNo ? 0 : k.charCodeAt(0) - 65;
      if (i >= 0 && i < opts.length) {
        e.preventDefault();
        const btn = rootRef.current?.querySelector<HTMLButtonElement>(`[data-choice-list] [data-key="${k}"]`);
        btn?.click(); btn?.focus();
      }
    }
  }, [screen, oneAtATime, current, goNext, seed]);

  useEffect(() => {
    if (mode !== 'live' || embedded) return;
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [mode, embedded, onKey]);

  // Auto-advance after a single pick, like pressing OK (one-at-a-time only).
  const autoTimer = useRef<number>();
  const onPicked = useCallback(() => {
    if (!oneAtATime) return;
    window.clearTimeout(autoTimer.current);
    autoTimer.current = window.setTimeout(() => goNextRef.current(), 380);
  }, [oneAtATime]);
  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;
  useEffect(() => () => window.clearTimeout(autoTimer.current), []);

  // ---------- classic ----------
  const submitClassic = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    for (const q of path) { const err = check(q); if (err) errs[q.id] = err; }
    setErrors(errs);
    const first = path.find((q) => errs[q.id]);
    if (first) {
      const el = rootRef.current?.querySelector<HTMLElement>(`[data-q="${first.id}"] input, [data-q="${first.id}"] textarea, [data-q="${first.id}"] select, [data-q="${first.id}"] button`);
      el?.focus();
      return;
    }
    finish(answers);
  };

  // ---------- layout ----------
  const darkish = themeIsDarkish(theme);
  const rootStyle: CSSProperties = { ...themeVars(theme), ...themeBackground(theme), ...props.style };
  const shell = `fv-root fv-public relative ${embedded ? 'h-full overflow-y-auto' : 'min-h-screen'} ${props.className ?? ''}`;
  const narrow = phone;

  const madeWith = !props.hideMadeWith && (
    <div className={embedded ? 'sticky bottom-0 left-0 p-4' : 'fixed bottom-4 left-4 z-10'} style={embedded ? { pointerEvents: 'none' } : undefined}>
      <span style={{ pointerEvents: 'auto' }}><MadeWith slug={slug} onDark={darkish} /></span>
    </div>
  );

  const honeypotField = (
    <div className="fv-hp" aria-hidden>
      <label>Leave this empty<input type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></label>
    </div>
  );

  if (screen === 'thankyou') {
    return (
      <div ref={rootRef} className={shell} style={rootStyle} onKeyDown={embedded ? onKey : undefined}>
        <ThankYou screen={thankYou} theme={theme} mode={mode} slug={slug} embedded={embedded} />
      </div>
    );
  }

  if (screen === 'welcome') {
    const mins = estimateMinutes(questions);
    return (
      <div ref={rootRef} className={shell} style={rootStyle} onKeyDown={embedded ? onKey : undefined}>
        <main className={`mx-auto flex ${embedded ? 'min-h-full' : 'min-h-screen'} max-w-form-one flex-col justify-center px-6 py-16`}>
          <div className="fv-q-in grid gap-4">
            <h1 className="display-m m-0" style={{ fontFamily: 'var(--font-display)' }}>{welcome.title || doc.title}</h1>
            {welcome.description && <p className="body-l m-0 whitespace-pre-line text-ink-muted">{welcome.description}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <button type="button" className="fv-btn fv-btn--accent" onClick={() => setScreen('questions')}>{welcome.buttonLabel || 'Start'}</button>
              <span className="small text-ink-muted">Takes about {mins} {mins === 1 ? 'minute' : 'minutes'}</span>
            </div>
          </div>
        </main>
        {madeWith}
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div ref={rootRef} className={shell} style={rootStyle}>
        <div className="fv-empty"><h3>No questions yet</h3><p>Add a question to see it here.</p></div>
      </div>
    );
  }

  if (!oneAtATime) {
    return (
      <div ref={rootRef} className={shell} style={rootStyle}>
        <form noValidate onSubmit={submitClassic} className={`mx-auto max-w-form px-6 ${narrow ? 'py-8' : 'py-16'} pb-28`}>
          <h1 className="display-m m-0 mb-12" style={{ fontFamily: 'var(--font-display)' }}>{doc.title}</h1>
          <div className="grid gap-12">
            {path.map((q, i) => (
              <QuestionBlock key={q.id} q={q} number={q.type === 'statement' ? null : counted.findIndex((x) => x.id === q.id) + 1 || i + 1}
                answers={answers} setAnswer={setAnswer} error={errors[q.id] ?? null} big={false} seed={seed} upload={upload} uid={uid} />
            ))}
          </div>
          {honeypotField}
          <div className="mt-12 grid justify-items-start gap-3">
            <button type="submit" className={`fv-btn fv-btn--accent ${submitting ? 'fv-btn--loading' : ''}`}>Submit</button>
            {submitError && <p className="fv-error m-0" role="alert" style={{ color: 'var(--ink)' }}><AlertCircle strokeWidth={1.75} aria-hidden />{submitError}</p>}
          </div>
        </form>
        {madeWith}
      </div>
    );
  }

  // One at a time
  const progress = counted.length ? Math.round(((countedPos < 0 ? position : countedPos) / counted.length) * 100) : 0;
  return (
    <div ref={rootRef} className={shell} style={rootStyle} onKeyDown={embedded ? onKey : undefined}>
      {settings.showProgress && (
        <div className={`${embedded ? 'sticky' : 'fixed'} inset-x-0 top-0 z-10 px-6 pt-6`}>
          <div className="mx-auto max-w-form-one">
            <div className="fv-progress" role="progressbar" aria-label="Progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${Math.max(progress, 4)}%` }} />
            </div>
          </div>
        </div>
      )}
      <main className={`mx-auto flex ${embedded ? 'min-h-full' : 'min-h-screen'} max-w-form-one flex-col px-6 ${narrow ? 'pb-24 pt-12' : 'pb-28 pt-16'} ${narrow || embedded ? 'justify-start' : 'justify-center'}`}>
        {current && (
          <div key={current.id + (override ?? '')} className={dir === 'fwd' ? 'fv-q-in' : 'fv-q-in-back'}>
            <QuestionBlock q={current} number={null}
              counter={current.type !== 'statement' && countedPos >= 0 ? `${countedPos + 1} of ${counted.length}` : undefined}
              answers={answers} setAnswer={setAnswer} error={errors[current.id] ?? null} big seed={seed} upload={upload} uid={uid}
              onPicked={current.type === 'multiple_choice' || current.type === 'yes_no' || current.type === 'opinion_scale' || current.type === 'rating' ? onPicked : undefined} />
            {honeypotField}
            <div className="mt-8 flex items-center gap-4">
              <button type="button" className={`fv-btn fv-btn--accent ${submitting ? 'fv-btn--loading' : ''}`} onClick={goNext}>
                {position >= total - 1 || nextTarget(current, answers[current.id]) === 'end' ? 'Submit' : current.type === 'statement' ? 'Continue' : 'OK'}
              </button>
              {!narrow && (
                <span className="caption hidden items-center gap-1 text-ink-muted sm:inline-flex">
                  {current.type === 'long_text' ? <>press Enter <CornerDownLeft size={12} aria-hidden /> · Shift + Enter for a new line</> : <>press Enter <CornerDownLeft size={12} aria-hidden /></>}
                </span>
              )}
              <div className="ml-auto flex gap-2">
                <button type="button" className="fv-btn fv-btn--secondary fv-btn--icon" aria-label="Previous question" onClick={goPrev} disabled={position === 0 && !welcome.enabled}>
                  <ChevronUp strokeWidth={1.75} />
                </button>
                <button type="button" className="fv-btn fv-btn--secondary fv-btn--icon" aria-label="Next question" onClick={goNext}>
                  <ChevronDown strokeWidth={1.75} />
                </button>
              </div>
            </div>
            {submitError && <p className="fv-error m-0 mt-4" role="alert" style={{ color: 'var(--ink)' }}><AlertCircle strokeWidth={1.75} aria-hidden />{submitError}</p>}
          </div>
        )}
      </main>
      {madeWith}
    </div>
  );
}

/** Title, description, answer control and error for one question. */
function QuestionBlock({ q, number, counter, answers, setAnswer, error, big, seed, upload, uid, onPicked }: {
  q: Question; number: number | null; counter?: string; answers: Answers; setAnswer: (id: string, v: AnswerValue) => void;
  error: string | null; big: boolean; seed: string; upload?: (f: File) => Promise<FileAnswer>; uid: string; onPicked?: () => void;
}) {
  const inputId = `${uid}-${q.id}`;
  const keyHint = q.type === 'multiple_choice' || q.type === 'checkboxes'
    ? 'Press a letter key to choose.' : q.type === 'yes_no' ? 'Press Y for yes or N for no.' : '';
  const statement = q.type === 'statement';
  return (
    <section data-q={q.id} className="grid gap-3" aria-labelledby={`${inputId}-title`}>
      {counter && <p className="small m-0 text-ink-muted">{counter}</p>}
      <h2 id={`${inputId}-title`} className={`m-0 ${big || statement ? 'question' : 'title'}`} style={{ fontFamily: statement ? 'var(--font-display)' : undefined }}>
        {number !== null && <span>{number}. </span>}
        {q.title || 'Untitled question'}
        {q.required && !statement && <span className="sr-only"> (required)</span>}
        {q.required && !statement && <span aria-hidden style={{ color: 'var(--ink-muted)' }}> *</span>}
      </h2>
      <p id={`${inputId}-desc`} className={`m-0 whitespace-pre-line text-ink-muted ${big ? 'body-l' : 'body'}`}>
        {q.description}
        {keyHint && <span className="sr-only"> {keyHint}</span>}
      </p>
      {!statement && (
        <div className="mt-3">
          {/* Text inputs need a label too: the visible title labels them */}
          {['short_text', 'long_text', 'email', 'number', 'phone', 'url', 'date', 'dropdown'].includes(q.type) && (
            <label htmlFor={inputId} className="sr-only">{q.title || 'Your answer'}</label>
          )}
          <QuestionInput q={q} answers={answers} setAnswer={setAnswer} error={error} big={big} seed={seed} upload={upload} inputId={inputId} onPicked={onPicked} />
          {error && (
            <p id={`${inputId}-err`} className="fv-error m-0 mt-2" role="alert" style={{ color: 'var(--ink)' }}>
              <AlertCircle strokeWidth={1.75} aria-hidden style={{ color: 'var(--danger)' }} />{error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function focusFirst(root: HTMLElement | null, errorOnly: boolean) {
  if (!root) return;
  requestAnimationFrame(() => {
    const sel = errorOnly ? '[aria-invalid="true"], [role="radiogroup"] button, [role="group"] button' : 'input:not([type="file"]):not([tabindex="-1"]), textarea, select, [data-choice-list] button, [role="radiogroup"] button';
    const el = root.querySelector<HTMLElement>(sel);
    if (el && !el.closest('.fv-hp')) el.focus({ preventScroll: true });
  });
}
