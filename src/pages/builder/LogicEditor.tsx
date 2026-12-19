import { Plus, Split, Trash2 } from 'lucide-react';
import type { FormDoc, LogicOperator, LogicRule, Question } from '../../types/form';
import { randomId } from '../../lib/id';
import { questionTitleOrDefault } from '../../lib/defaults';

/**
 * Settings panel → Logic (DESIGN.md §7.5): rules shown as sentences, e.g.
 * "If answer is [Other] → jump to [Q4]", with operator and target dropdowns. Violet-tint rule cards.
 * Jumps only go forward, so a form can never loop.
 */
export function LogicEditor({ q, doc, onChange }: { q: Question; doc: FormDoc; onChange: (rules: LogicRule[]) => void }) {
  const rules = q.logic ?? [];
  const i = doc.questions.findIndex((x) => x.id === q.id);
  const later = doc.questions.slice(i + 1);
  const counted = doc.questions.filter((x) => x.type !== 'statement');
  const label = (x: Question) => (x.type === 'statement' ? `Statement: ${questionTitleOrDefault(x)}` : `${counted.indexOf(x) + 1}. ${questionTitleOrDefault(x)}`);

  const choices: string[] | null =
    q.type === 'yes_no' ? ['Yes', 'No']
      : q.options ? [...q.options.map((o) => o.label), ...(q.allowOther ? ['Other'] : [])]
        : q.type === 'opinion_scale' ? Array.from({ length: 11 }, (_, n) => String(n))
          : q.type === 'rating' ? Array.from({ length: q.max ?? 5 }, (_, n) => String(n + 1))
            : null;

  const set = (id: string, p: Partial<LogicRule>) => onChange(rules.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = () => onChange([...rules, { id: randomId(6), op: 'is', value: choices?.[0] ?? '', target: later[0]?.id ?? 'end' }]);

  if (q.type === 'statement' || q.type === 'file_upload' || q.type === 'matrix' || q.type === 'ranking') {
    const why = { statement: 'Statements have no answer, so they can’t have logic jumps.', file_upload: 'File uploads can’t have logic jumps.', matrix: 'Likert grids can’t have logic jumps yet.', ranking: 'Ranking questions can’t have logic jumps yet.' }[q.type];
    return <p className="body m-0 text-ink-muted">{why}</p>;
  }

  return (
    <div className="grid gap-4">
      <p className="body m-0 text-ink-muted">Send people to a later question, or to the end, based on their answer. Rules are checked from top to bottom.</p>
      {rules.map((r) => (
        <div key={r.id} className="grid gap-3 rounded-input bg-violet-tint p-4">
          <div className="flex items-center justify-between">
            <span className="small inline-flex items-center gap-1 font-semibold text-violet-deep"><Split size={14} strokeWidth={1.75} aria-hidden />Logic jump</span>
            <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon" aria-label="Remove this rule" onClick={() => onChange(rules.filter((x) => x.id !== r.id))}><Trash2 strokeWidth={1.75} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-body">
            <span>If answer</span>
            <select aria-label="Condition" className="fv-select w-auto" style={{ minHeight: 36, paddingBlock: 4 }} value={r.op} onChange={(e) => set(r.id, { op: e.target.value as LogicOperator })}>
              <option value="is">is</option>
              <option value="is_not">is not</option>
              {!choices && <option value="contains">contains</option>}
            </select>
            {choices ? (
              <select aria-label="Answer" className="fv-select w-auto max-w-full" style={{ minHeight: 36, paddingBlock: 4 }} value={r.value} onChange={(e) => set(r.id, { value: e.target.value })}>
                {!choices.includes(r.value) && <option value={r.value}>{r.value || 'Pick an answer'}</option>}
                {choices.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            ) : (
              <input aria-label="Answer" className="fv-input" style={{ minHeight: 36, paddingBlock: 4 }} placeholder="Type a word or answer" value={r.value} onChange={(e) => set(r.id, { value: e.target.value })} />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-body">
            <span aria-hidden>→</span><span>jump to</span>
            <select aria-label="Jump to" className="fv-select min-w-0 flex-1" style={{ minHeight: 36, paddingBlock: 4 }} value={r.target} onChange={(e) => set(r.id, { target: e.target.value })}>
              {later.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
              <option value="end">End of form (thank-you screen)</option>
            </select>
          </div>
        </div>
      ))}
      <button type="button" className="fv-btn fv-btn--secondary justify-self-start" onClick={add}><Plus strokeWidth={1.75} aria-hidden />Add a rule</button>
      {rules.length > 0 && <p className="small m-0 text-ink-muted">If no rule matches, people go to the next question.</p>}
    </div>
  );
}
