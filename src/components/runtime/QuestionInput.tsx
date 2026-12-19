import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Star, Upload, X } from 'lucide-react';
import type { AnswerValue, Answers, FileAnswer, MatrixAnswer, Question } from '../../types/form';
import { FILE_KINDS, fileAllowed, otherKey, seededShuffle } from '../../lib/logic';
import { fmtBytes } from '../../lib/format';
import { MAX_FILE_BYTES } from '../../lib/formsApi';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface QuestionInputProps {
  q: Question;
  answers: Answers;
  setAnswer: (id: string, v: AnswerValue) => void;
  error: string | null;
  /** One-at-a-time mode: bigger answers and keyboard letters */
  big: boolean;
  /** Called when a single pick should move on (one-at-a-time) */
  onPicked?: () => void;
  /** Uploads a file and returns what to store; absent in preview/demo */
  upload?: (file: File) => Promise<FileAnswer>;
  seed: string;
  inputId: string;
}

/** The ordered option labels as shown, including "Other" (used for keyboard letters too). */
export function visibleOptions(q: Question, seed: string): string[] {
  const labels = (q.options ?? []).map((o) => o.label);
  const ordered = q.randomize ? seededShuffle(labels, seed + q.id) : labels;
  return q.allowOther ? [...ordered, 'Other'] : ordered;
}

/** The answer control for one question. Shared by one-at-a-time and classic modes. */
export function QuestionInput({ q, answers, setAnswer, error, big, onPicked, upload, seed, inputId }: QuestionInputProps) {
  const value = answers[q.id];
  const errId = error ? `${inputId}-err` : undefined;
  const describedBy = [errId, `${inputId}-desc`].filter(Boolean).join(' ');
  const textCls = big ? 'answer' : '';

  switch (q.type) {
    case 'short_text':
    case 'email':
    case 'number':
    case 'phone':
    case 'url': {
      const typeAttr = { short_text: 'text', email: 'email', number: 'text', phone: 'tel', url: 'url' }[q.type];
      const auto = { short_text: 'on', email: 'email', number: 'off', phone: 'tel', url: 'url' }[q.type];
      return (
        <input id={inputId} className={`fv-input ${textCls}`} style={big ? { minHeight: 56 } : undefined}
          type={typeAttr} inputMode={q.type === 'number' ? 'decimal' : undefined} autoComplete={auto}
          placeholder={q.placeholder || (q.type === 'email' ? 'name@example.nl' : q.type === 'url' ? 'https://' : 'Type your answer')}
          value={(value as string) ?? ''} maxLength={q.type === 'short_text' && q.max ? q.max : undefined}
          aria-invalid={error ? true : undefined} aria-describedby={describedBy} aria-required={q.required}
          onChange={(e) => setAnswer(q.id, e.target.value)} />
      );
    }
    case 'long_text':
      return (
        <textarea id={inputId} className={`fv-textarea ${textCls}`} rows={big ? 4 : 3}
          placeholder={q.placeholder || 'Type your answer'} value={(value as string) ?? ''} maxLength={q.max || undefined}
          aria-invalid={error ? true : undefined} aria-describedby={describedBy} aria-required={q.required}
          onChange={(e) => setAnswer(q.id, e.target.value)} />
      );
    case 'date':
      return (
        <input id={inputId} type="date" className={`fv-input ${textCls}`} style={{ maxWidth: 280, ...(big ? { minHeight: 56 } : {}) }}
          value={(value as string) ?? ''} aria-invalid={error ? true : undefined} aria-describedby={describedBy} aria-required={q.required}
          onChange={(e) => setAnswer(q.id, e.target.value)} />
      );
    case 'dropdown': {
      const opts = visibleOptions(q, seed);
      return (
        <>
          <select id={inputId} className={`fv-select ${textCls}`} style={big ? { minHeight: 56 } : undefined} value={(value as string) ?? ''}
            aria-invalid={error ? true : undefined} aria-describedby={describedBy} aria-required={q.required}
            onChange={(e) => setAnswer(q.id, e.target.value)}>
            <option value="">{q.placeholder || 'Choose an answer'}</option>
            {opts.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          {value === 'Other' && <OtherInput q={q} answers={answers} setAnswer={setAnswer} big={big} />}
        </>
      );
    }
    case 'multiple_choice':
    case 'checkboxes':
    case 'yes_no':
      return <ChoiceList q={q} answers={answers} setAnswer={setAnswer} big={big} onPicked={onPicked} seed={seed} labelledBy={`${inputId}-title`} describedBy={describedBy} />;
    case 'rating': {
      const max = Math.min(10, Math.max(1, q.max ?? 5));
      const v = typeof value === 'number' ? value : 0;
      return (
        <div className="fv-rating" role="radiogroup" aria-labelledby={`${inputId}-title`} aria-describedby={describedBy}>
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" role="radio" className="fv-star" aria-checked={n <= v} aria-label={`${n} of ${max} stars`}
              onClick={() => { setAnswer(q.id, n === v && !q.required ? null : n); onPicked?.(); }}>
              <Star strokeWidth={1.75} fill={n <= v ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
      );
    }
    case 'opinion_scale': {
      const v = typeof value === 'number' ? value : null;
      return (
        <div>
          <ScaleGrid>
            {Array.from({ length: 11 }, (_, n) => (
              <button key={n} type="button" role="radio" aria-checked={v === n} aria-label={`${n}`}
                onClick={() => { setAnswer(q.id, n); onPicked?.(); }}>{n}</button>
            ))}
          </ScaleGrid>
          {(q.minLabel || q.maxLabel) && (
            <div className="fv-scale-labels" aria-hidden><span>{q.minLabel}</span><span>{q.maxLabel}</span></div>
          )}
        </div>
      );
    }
    case 'matrix':
      return <MatrixGrid q={q} value={value} setAnswer={setAnswer} labelledBy={`${inputId}-title`} describedBy={describedBy} />;
    case 'ranking':
      return <RankingList q={q} value={value} setAnswer={setAnswer} big={big} seed={seed} labelledBy={`${inputId}-title`} describedBy={describedBy} />;
    case 'file_upload':
      return <FileInput q={q} value={value as FileAnswer | null} setAnswer={setAnswer} upload={upload} inputId={inputId} describedBy={describedBy} />;
    case 'statement':
      return null;
  }
}

/** Opinion scale grid: 11 in a row, wrapping to 6 + 5 under 480px (DESIGN.md §5). */
function ScaleGrid({ children }: { children: React.ReactNode }) {
  return <div className="fv-scale fv-scale--wrap" role="radiogroup">{children}</div>;
}

function ChoiceList({ q, answers, setAnswer, big, onPicked, seed, labelledBy, describedBy }: {
  q: Question; answers: Answers; setAnswer: (id: string, v: AnswerValue) => void; big: boolean; onPicked?: () => void; seed: string; labelledBy: string; describedBy: string;
}) {
  const multi = q.type === 'checkboxes';
  const value = answers[q.id];
  const opts = useMemo(() => (q.type === 'yes_no' ? ['Yes', 'No'] : visibleOptions(q, seed)), [q, seed]);
  const valOf = (label: string) => (q.type === 'yes_no' ? label.toLowerCase() : label);
  const selected = (label: string) => (multi ? Array.isArray(value) && value.includes(label) : value === valOf(label));

  const toggle = (label: string) => {
    if (multi) {
      const cur = Array.isArray(value) ? value : [];
      setAnswer(q.id, cur.includes(label) ? cur.filter((x) => x !== label) : [...cur, label]);
    } else {
      setAnswer(q.id, valOf(label));
      if (label !== 'Other') onPicked?.();
    }
  };

  return (
    <div className="grid gap-2" role={multi ? 'group' : 'radiogroup'} aria-labelledby={labelledBy} aria-describedby={describedBy} data-choice-list>
      {opts.map((label, i) => {
        const key = q.type === 'yes_no' ? label[0] : LETTERS[i] ?? '';
        return (
          <button key={label + i} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={selected(label)}
            className="fv-option" style={big ? undefined : { fontSize: 15, minHeight: 48 }} data-key={key}
            onClick={() => toggle(label)}>
            <span className="fv-key" aria-hidden>{key}</span>
            <span>{label}</span>
            <Check className="fv-check" strokeWidth={2} aria-hidden />
          </button>
        );
      })}
      {selected('Other') && <OtherInput q={q} answers={answers} setAnswer={setAnswer} big={big} />}
    </div>
  );
}

/** Likert grid: each statement gets one pick on the answer scale. */
function MatrixGrid({ q, value, setAnswer, labelledBy, describedBy }: {
  q: Question; value: AnswerValue | undefined; setAnswer: (id: string, v: AnswerValue) => void; labelledBy: string; describedBy: string;
}) {
  const m = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as MatrixAnswer;
  const cols = (q.options ?? []).map((o) => o.label);
  return (
    <div className="fv-matrix" role="group" aria-labelledby={labelledBy} aria-describedby={describedBy}>
      {(q.rows ?? []).map((r) => (
        <div key={r.id} className="fv-matrix__row">
          <span className="fv-matrix__label" id={`${q.id}-${r.id}`}>{r.label}</span>
          <div className="fv-matrix__opts" role="radiogroup" aria-labelledby={`${q.id}-${r.id}`} style={{ '--n': cols.length } as React.CSSProperties}>
            {cols.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={m[r.id] === c} className="fv-matrix__opt"
                onClick={() => setAnswer(q.id, { ...m, [r.id]: c })}>{c}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Ranking: tap items from most to least important. Each tap gives the next number; tap again to undo. */
function RankingList({ q, value, setAnswer, big, seed, labelledBy, describedBy }: {
  q: Question; value: AnswerValue | undefined; setAnswer: (id: string, v: AnswerValue) => void; big: boolean; seed: string; labelledBy: string; describedBy: string;
}) {
  const items = useMemo(() => {
    const labels = (q.options ?? []).map((o) => o.label);
    return q.randomize ? seededShuffle(labels, seed + q.id) : labels;
  }, [q, seed]);
  const order = Array.isArray(value) ? value.filter((x) => items.includes(x)) : [];
  const toggle = (label: string) => {
    const next = order.includes(label) ? order.filter((x) => x !== label) : [...order, label];
    setAnswer(q.id, next.length ? next : null);
  };
  const helpId = `${q.id}-rank-help`;
  return (
    <div className="grid gap-2">
      <p id={helpId} className="small m-0 text-ink-muted">Tap the items from most to least important. Tap one again to take it out.</p>
      <div className="grid gap-2" role="group" aria-labelledby={labelledBy} aria-describedby={`${helpId} ${describedBy}`} data-choice-list>
        {items.map((label, i) => {
          const rank = order.indexOf(label) + 1;
          const key = LETTERS[i] ?? '';
          return (
            <button key={label + i} type="button" aria-pressed={rank > 0} aria-label={rank ? `${label}, number ${rank}` : label}
              className="fv-option" style={big ? undefined : { fontSize: 15, minHeight: 48 }} data-key={key} onClick={() => toggle(label)}>
              <span className="fv-key" aria-hidden style={rank ? { background: 'var(--opt, var(--blue))', borderColor: 'var(--opt, var(--blue))', color: 'var(--on-blue)' } : undefined}>{rank || key}</span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      {order.length > 0 && (
        <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm justify-self-start" onClick={() => setAnswer(q.id, null)}>Start again</button>
      )}
    </div>
  );
}

function OtherInput({ q, answers, setAnswer, big }: { q: Question; answers: Answers; setAnswer: (id: string, v: AnswerValue) => void; big: boolean }) {
  return (
    <input className={`fv-input ${big ? 'answer' : ''}`} aria-label="Your other answer" placeholder="Type your answer" autoFocus
      value={(answers[otherKey(q.id)] as string) ?? ''} onChange={(e) => setAnswer(otherKey(q.id), e.target.value)} />
  );
}

function FileInput({ q, value, setAnswer, upload, inputId, describedBy }: {
  q: Question; value: FileAnswer | null; setAnswer: (id: string, v: AnswerValue) => void; upload?: (f: File) => Promise<FileAnswer>; inputId: string; describedBy: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setErr(null);
    if (!fileAllowed(q.fileTypes, file.name)) { setErr(`This file type isn't allowed here. ${FILE_KINDS[q.fileTypes ?? 'any'].error ?? ''}`.trim()); return; }
    if (file.size > MAX_FILE_BYTES) { setErr(`This file is ${fmtBytes(file.size)}. Choose one of 5 MB or less.`); return; }
    setBusy(true);
    try {
      const stored = upload ? await upload(file) : { path: '', name: file.name, size: file.size, type: file.type };
      setAnswer(q.id, stored);
    } catch {
      setErr("Couldn't upload the file. Check your connection and try again.");
    } finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };

  return (
    <div className="grid gap-2">
      <input ref={ref} id={inputId} type="file" accept={FILE_KINDS[q.fileTypes ?? 'any'].accept} className="sr-only" aria-describedby={describedBy} onChange={(e) => pick(e.target.files?.[0])} />
      {value ? (
        <div className="fv-option" style={{ cursor: 'default' }}>
          <span className="fv-key" aria-hidden><Upload size={14} strokeWidth={1.75} /></span>
          <span className="min-w-0 flex-1 truncate">{value.name} <span className="small text-ink-muted">({fmtBytes(value.size)})</span></span>
          <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon" aria-label="Remove file" onClick={() => setAnswer(q.id, null)}><X strokeWidth={1.75} /></button>
        </div>
      ) : (
        <button type="button" className={`fv-option justify-center ${busy ? 'opacity-60' : ''}`} style={{ borderStyle: 'dashed', minHeight: 96 }}
          onClick={() => ref.current?.click()} disabled={busy}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}>
          <Upload strokeWidth={1.75} aria-hidden />
          <span>{busy ? 'Uploading…' : 'Choose a file or drop it here'}</span>
        </button>
      )}
      <p className="fv-help m-0">Up to 5 MB.</p>
      {err && <p className="fv-error m-0" role="alert"><AlertCircle strokeWidth={1.75} aria-hidden />{err}</p>}
    </div>
  );
}
