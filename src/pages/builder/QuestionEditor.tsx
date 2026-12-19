import { Copy, Plus, Trash2, X, Split } from 'lucide-react';
import type { FormDoc, Question, QuestionType } from '../../types/form';
import { QUESTION_TYPES, hasOptionList, hasOptions, isTextType, typeInfo } from '../../lib/questionTypes';
import { randomId } from '../../lib/id';
import { FILE_KINDS, QUIZ_TYPES } from '../../lib/logic';
import type { ChoiceOption, FileKind } from '../../types/form';
import { Field, Switch } from '../../components/ui/Field';

const numOrUndef = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Number(v));

/** Settings panel → Question (DESIGN.md §7.5). */
export function QuestionEditor({ q, doc, onChange, onChangeType, onDuplicate, onDelete, onOpenLogic }: {
  q: Question; doc: FormDoc; onChange: (p: Partial<Question>) => void; onChangeType: (t: QuestionType) => void;
  onDuplicate: () => void; onDelete: () => void; onOpenLogic: () => void;
}) {
  const info = typeInfo(q.type);
  const statement = q.type === 'statement';
  const opts = q.options ?? [];


  const ruleText = (q.logic ?? []).filter((r) => r.target).map((r) => {
    const target = r.target === 'end' ? 'the end' : `question ${doc.questions.filter((x) => x.type !== 'statement').findIndex((x) => x.id === r.target) + 1}`;
    const op = r.op === 'is' ? 'is' : r.op === 'is_not' ? 'is not' : 'contains';
    return `If the answer ${op} ${r.value || '…'}, jump to ${target}.`;
  });

  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-2">
        <span className={`fv-chip fv-chip--${info.colour}`}><info.icon strokeWidth={1.75} aria-hidden />{info.label}</span>
        <div className="flex gap-1">
          <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon fv-tip" data-tip="Duplicate" aria-label="Duplicate question" onClick={onDuplicate}><Copy strokeWidth={1.75} /></button>
          <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon fv-tip" data-tip="Delete" aria-label="Delete question" onClick={onDelete}><Trash2 strokeWidth={1.75} /></button>
        </div>
      </div>

      <Field id="q-type" label="Question type">
        <select id="q-type" className="fv-select" value={q.type} onChange={(e) => onChangeType(e.target.value as QuestionType)}>
          {QUESTION_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
        </select>
      </Field>

      <Field id="q-title" label={statement ? 'Text' : 'Question'}>
        <textarea id="q-title" className="fv-textarea" style={{ minHeight: 64 }} rows={2} value={q.title} placeholder={statement ? 'What do you want to say?' : 'Type your question'}
          onChange={(e) => onChange({ title: e.target.value })} />
      </Field>

      <Field id="q-desc" label="Description">
        <textarea id="q-desc" className="fv-textarea" style={{ minHeight: 64 }} rows={2} value={q.description ?? ''} placeholder="Add a short explanation (optional)"
          onChange={(e) => onChange({ description: e.target.value })} />
      </Field>

      {(isTextType(q.type) || q.type === 'dropdown') && (
        <Field id="q-ph" label="Placeholder">
          <input id="q-ph" className="fv-input" value={q.placeholder ?? ''} placeholder={q.type === 'dropdown' ? 'Choose an answer' : 'Type your answer'} onChange={(e) => onChange({ placeholder: e.target.value })} />
        </Field>
      )}

      {q.type === 'matrix' && (
        <ListEditor legend="Statements (rows)" name="Statement" items={q.rows ?? []} onChange={(rows) => onChange({ rows })} />
      )}
      {hasOptionList(q.type) && (
        <ListEditor legend={q.type === 'matrix' ? 'Answer scale (columns)' : q.type === 'ranking' ? 'Items to rank' : 'Options'}
          name={q.type === 'matrix' ? 'Answer' : q.type === 'ranking' ? 'Item' : 'Option'} items={opts} onChange={(options) => onChange({ options })} />
      )}

      {doc.settings.quiz && QUIZ_TYPES.includes(q.type) && (
        <Field id="q-correct" label="Correct answer" help="Used for the score people see at the end.">
          <select id="q-correct" className="fv-select" value={q.correct ?? ''} onChange={(e) => onChange({ correct: e.target.value || undefined })}>
            <option value="">No correct answer</option>
            {q.type === 'yes_no'
              ? <><option value="yes">Yes</option><option value="no">No</option></>
              : opts.map((o) => <option key={o.id} value={o.id}>{o.label || 'Empty option'}</option>)}
          </select>
        </Field>
      )}

      {q.type === 'file_upload' && (
        <Field id="q-files" label="Allowed files">
          <select id="q-files" className="fv-select" value={q.fileTypes ?? 'any'} onChange={(e) => onChange({ fileTypes: e.target.value as FileKind })}>
            {(Object.keys(FILE_KINDS) as FileKind[]).map((k) => <option key={k} value={k}>{FILE_KINDS[k].label}</option>)}
          </select>
        </Field>
      )}

      {q.type === 'number' && (
        <div className="grid grid-cols-2 gap-3">
          <Field id="q-min" label="Lowest"><input id="q-min" className="fv-input" inputMode="decimal" value={q.min ?? ''} onChange={(e) => onChange({ min: numOrUndef(e.target.value) })} /></Field>
          <Field id="q-max" label="Highest"><input id="q-max" className="fv-input" inputMode="decimal" value={q.max ?? ''} onChange={(e) => onChange({ max: numOrUndef(e.target.value) })} /></Field>
        </div>
      )}
      {(q.type === 'short_text' || q.type === 'long_text') && (
        <Field id="q-maxlen" label="Most characters" help="Leave empty for no limit.">
          <input id="q-maxlen" className="fv-input" inputMode="numeric" value={q.max ?? ''} onChange={(e) => onChange({ max: numOrUndef(e.target.value) })} />
        </Field>
      )}
      {q.type === 'checkboxes' && (
        <div className="grid grid-cols-2 gap-3">
          <Field id="q-minp" label="Fewest picks"><input id="q-minp" className="fv-input" inputMode="numeric" value={q.min ?? ''} onChange={(e) => onChange({ min: numOrUndef(e.target.value) })} /></Field>
          <Field id="q-maxp" label="Most picks"><input id="q-maxp" className="fv-input" inputMode="numeric" value={q.max ?? ''} onChange={(e) => onChange({ max: numOrUndef(e.target.value) })} /></Field>
        </div>
      )}
      {q.type === 'rating' && (
        <Field id="q-stars" label="Number of stars">
          <select id="q-stars" className="fv-select" value={q.max ?? 5} onChange={(e) => onChange({ max: Number(e.target.value) })}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </Field>
      )}
      {q.type === 'opinion_scale' && (
        <div className="grid grid-cols-2 gap-3">
          <Field id="q-lo" label="Label at 0"><input id="q-lo" className="fv-input" value={q.minLabel ?? ''} onChange={(e) => onChange({ minLabel: e.target.value })} /></Field>
          <Field id="q-hi" label="Label at 10"><input id="q-hi" className="fv-input" value={q.maxLabel ?? ''} onChange={(e) => onChange({ maxLabel: e.target.value })} /></Field>
        </div>
      )}

      {!statement && (
        <div className="grid gap-3">
          <Switch id="q-req" checked={q.required} onChange={(v) => onChange({ required: v })}>Required</Switch>
          {hasOptions(q.type) && <Switch id="q-other" checked={!!q.allowOther} onChange={(v) => onChange({ allowOther: v })}>Add an "Other" option</Switch>}
          {(hasOptions(q.type) || q.type === 'ranking') && <Switch id="q-rand" checked={!!q.randomize} onChange={(v) => onChange({ randomize: v })}>{q.type === 'ranking' ? 'Shuffle the items' : 'Randomize options'}</Switch>}
        </div>
      )}

      {ruleText.length > 0 ? (
        <button type="button" onClick={onOpenLogic} className="grid cursor-pointer gap-1 rounded-input border-0 bg-violet-tint p-4 text-left text-ink">
          <span className="small inline-flex items-center gap-1 font-semibold text-violet-deep"><Split size={14} strokeWidth={1.75} aria-hidden />Logic jump</span>
          {ruleText.map((t, i) => <span key={i} className="small">{t}</span>)}
        </button>
      ) : !statement && q.type !== 'matrix' && q.type !== 'ranking' && (
        <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm justify-self-start" onClick={onOpenLogic}><Split strokeWidth={1.75} aria-hidden />Add a logic jump</button>
      )}
    </div>
  );
}

/** Settings panel for the welcome and thank-you screens. */
export function ScreenEditor({ which, doc, update }: { which: 'welcome' | 'thankyou'; doc: FormDoc; update: (fn: (d: FormDoc) => FormDoc) => void }) {
  if (which === 'welcome') {
    const w = doc.welcome;
    const set = (p: Partial<typeof w>) => update((d) => ({ ...d, welcome: { ...d.welcome, ...p } }));
    return (
      <div className="grid gap-5">
        <span className="fv-chip fv-chip--pink justify-self-start">Welcome screen</span>
        <Switch id="w-on" checked={w.enabled} onChange={(v) => set({ enabled: v })}>Show a welcome screen</Switch>
        <Field id="w-title" label="Title"><input id="w-title" className="fv-input" value={w.title} disabled={!w.enabled} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field id="w-desc" label="Description"><textarea id="w-desc" className="fv-textarea" value={w.description} disabled={!w.enabled} placeholder="Tell people what this form is for (optional)" onChange={(e) => set({ description: e.target.value })} /></Field>
        <Field id="w-btn" label="Button text"><input id="w-btn" className="fv-input" value={w.buttonLabel} disabled={!w.enabled} maxLength={30} onChange={(e) => set({ buttonLabel: e.target.value })} /></Field>
      </div>
    );
  }
  const t = doc.thankYou;
  const set = (p: Partial<typeof t>) => update((d) => ({ ...d, thankYou: { ...d.thankYou, ...p } }));
  return (
    <div className="grid gap-5">
      <span className="fv-chip fv-chip--pink justify-self-start">Thank-you screen</span>
      <Field id="t-title" label="Title"><input id="t-title" className="fv-input" value={t.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field id="t-desc" label="Message"><textarea id="t-desc" className="fv-textarea" value={t.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <Field id="t-url" label="Send people to a web page afterwards" help="Optional. They go there 5 seconds after submitting.">
        <input id="t-url" className="fv-input" type="url" placeholder="https://" value={t.redirectUrl} onChange={(e) => set({ redirectUrl: e.target.value })} />
      </Field>
    </div>
  );
}

/** Editable list of labels (options, Likert statements or answers, ranking items). Enter adds a new line. */
function ListEditor({ legend, name, items, onChange }: { legend: string; name: string; items: ChoiceOption[]; onChange: (items: ChoiceOption[]) => void }) {
  const set = (id: string, label: string) => onChange(items.map((o) => (o.id === id ? { ...o, label } : o)));
  const add = () => onChange([...items, { id: randomId(6), label: `${name} ${items.length + 1}` }]);
  const remove = (id: string) => onChange(items.filter((o) => o.id !== id));
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="fv-label mb-2">{legend}</legend>
      {items.map((o, i) => (
        <div key={o.id} className="flex items-center gap-2">
          <input className="fv-input" aria-label={`${name} ${i + 1}`} value={o.label} onChange={(e) => set(o.id, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
          <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon flex-none" aria-label={`Remove ${o.label}`} disabled={items.length <= 1} onClick={() => remove(o.id)}><X strokeWidth={1.75} /></button>
        </div>
      ))}
      <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm justify-self-start" onClick={add}><Plus strokeWidth={1.75} aria-hidden />Add {name.toLowerCase()}</button>
    </fieldset>
  );
}
