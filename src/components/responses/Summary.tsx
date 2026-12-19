import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Check, Eye, Play, Download } from 'lucide-react';
import type { FileAnswer, FormDoc, FormRow, Question, ResponseRow } from '../../types/form';
import { typeInfo } from '../../lib/questionTypes';
import { answerToText, otherKey } from '../../lib/logic';
import { fmtDate, fmtNumber, plural } from '../../lib/format';
import { signedFileUrl } from '../../lib/formsApi';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useToast } from '../../hooks/useToast';
import { AdSlot, AD_SLOTS, useAdActive } from '../AdSlot';
import { Dialog } from '../ui/Dialog';
import crowd from '../../assets/patterns/pattern-crowd.svg';

/** Response summary (DESIGN.md §7.7): funnel row, then one card per question. */
export function Summary({ row, doc, rows, onCopyLink }: { row: FormRow; doc: FormDoc; rows: ResponseRow[]; onCopyLink: () => void }) {
  const adOn = useAdActive(AD_SLOTS.summary);
  const wide = useMediaQuery('(min-width: 1280px)') && adOn;
  const questions = doc.questions.filter((q) => q.type !== 'statement');
  const completions = Math.max(row.response_count, rows.length);
  const starts = Math.max(row.start_count, completions);
  const views = Math.max(row.view_count, starts);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '0%');
  const ad = <AdSlot id={AD_SLOTS.summary} />;

  const stats = (
    <div className="grid gap-5 sm:grid-cols-3">
      <div className="fv-stat fv-stat--blue">
        <span className="fv-stat__label"><Eye strokeWidth={1.75} aria-hidden />Views</span>
        <span className="fv-stat__value">{fmtNumber(views)}</span>
        <span className="fv-stat__note">{row.published_at ? `Since published on ${fmtDate(row.published_at)}` : 'Not published yet'}</span>
      </div>
      <div className="fv-stat fv-stat--violet">
        <span className="fv-stat__label"><Play strokeWidth={1.75} aria-hidden />Starts</span>
        <span className="fv-stat__value">{fmtNumber(starts)}</span>
        <span className="fv-stat__note">{pct(starts, views)} of views</span>
      </div>
      <div className="fv-stat fv-stat--green">
        <span className="fv-stat__label"><Check strokeWidth={1.75} aria-hidden />Completions</span>
        <span className="fv-stat__value">{fmtNumber(completions)}</span>
        <span className="fv-stat__note">{pct(completions, starts)} of starts</span>
      </div>
    </div>
  );

  const cards = questions.map((q) => <QuestionSummary key={q.id} q={q} number={questions.indexOf(q) + 1} rows={rows} />);

  return (
    <div className={`grid gap-5 ${wide ? 'grid-cols-[1fr_300px] items-start' : ''}`}>
      <div className="grid gap-5">
        {stats}
        {rows.length === 0 ? (
          <div className="fv-card fv-empty">
            <h3>No responses yet</h3>
            <p>{row.published_doc ? 'Share your link to get the first one.' : 'Publish your form, then share the link to get the first one.'}</p>
            {row.published_doc && <button type="button" className="fv-btn fv-btn--primary" onClick={onCopyLink}>Copy link</button>}
          </div>
        ) : (
          cards.flatMap((c, i) => (!wide && i === 2 ? [c, <div key="ad">{ad}</div>] : [c]))
        )}
        {!wide && rows.length > 0 && cards.length < 3 && ad}
      </div>
      {wide && <div className="sticky top-0">{ad}</div>}
      <Milestone formId={row.id} count={completions} />
    </div>
  );
}

function QuestionSummary({ q, number, rows }: { q: Question; number: number; rows: ResponseRow[] }) {
  const info = typeInfo(q.type);
  const answered = rows.filter((r) => { const v = r.answers[q.id]; return v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length); });
  return (
    <section className="fv-card grid gap-4" aria-labelledby={`sq-${q.id}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 id={`sq-${q.id}`} className="heading m-0">{number}. {q.title || 'Untitled question'}</h2>
        <span className={`fv-chip fv-chip--${info.colour} flex-none`}>{info.label}</span>
      </div>
      {answered.length === 0 ? (
        <p className="body m-0 text-ink-muted">No answers to this question yet.</p>
      ) : ['multiple_choice', 'checkboxes', 'dropdown', 'yes_no'].includes(q.type) ? (
        <ChoiceBars q={q} rows={answered} colour={info.colour} />
      ) : q.type === 'matrix' ? (
        <MatrixHeat q={q} rows={answered} />
      ) : q.type === 'ranking' ? (
        <RankingBars q={q} rows={answered} />
      ) : q.type === 'rating' || q.type === 'opinion_scale' ? (
        <ScaleChart q={q} rows={answered} />
      ) : q.type === 'file_upload' ? (
        <FileList q={q} rows={answered} />
      ) : (
        <TextList q={q} rows={answered} />
      )}
    </section>
  );
}

function ChoiceBars({ q, rows, colour }: { q: Question; rows: ResponseRow[]; colour: string }) {
  const data = useMemo(() => {
    const counts = new Map<string, number>();
    const base = q.type === 'yes_no' ? ['Yes', 'No'] : [...(q.options ?? []).map((o) => o.label), ...(q.allowOther ? ['Other'] : [])];
    base.forEach((b) => counts.set(b, 0));
    for (const r of rows) {
      const v = r.answers[q.id];
      const list = Array.isArray(v) ? v : [answerToText(q, v)];
      list.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [q, rows]);
  const others = rows.map((r) => r.answers[otherKey(q.id)]).filter((x): x is string => typeof x === 'string' && !!x.trim());
  return (
    <div className="grid gap-3">
      {data.map(([label, n]) => {
        const p = Math.round((n / rows.length) * 100);
        return (
          <div key={label} className="fv-bar">
            <span className="truncate" title={label}>{label}</span>
            <div className="fv-bar__track" role="img" aria-label={`${label}: ${p}%, ${plural(n, 'answer')}`}>
              <div className="fv-bar__fill" style={{ width: `${Math.max(p, n ? 4 : 0)}%`, background: `var(--${colour})` }} />
            </div>
            <span className="fv-bar__pct">{p}%</span>
          </div>
        );
      })}
      <p className="small m-0 text-ink-muted">{plural(rows.length, 'answer')}{q.type === 'checkboxes' ? ' (people could pick more than one)' : ''}</p>
      {others.length > 0 && (
        <details className="small">
          <summary className="cursor-pointer text-ink-muted">Show {plural(others.length, '"Other" answer')}</summary>
          <ul className="m-0 mt-2 grid gap-1 pl-5">{others.slice(0, 50).map((o, i) => <li key={i}>{o}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

/** Likert grid: one row per statement, a cell per answer; darker = more people. Average uses 1 for the first column. */
function MatrixHeat({ q, rows }: { q: Question; rows: ResponseRow[] }) {
  const cols = (q.options ?? []).map((o) => o.label);
  const stats = (q.rows ?? []).map((r) => {
    const picks = rows.map((x) => (x.answers[q.id] as Record<string, string> | undefined)?.[r.id]).filter((v): v is string => !!v);
    const counts = cols.map((c) => picks.filter((p) => p === c).length);
    const scored = picks.map((p) => cols.indexOf(p) + 1).filter((n) => n > 0);
    const avg = scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : null;
    return { r, n: picks.length, counts, avg };
  });
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto">
        <table className="fv-heat">
          <thead>
            <tr><td /> {cols.map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col">Average</th></tr>
          </thead>
          <tbody>
            {stats.map(({ r, n, counts, avg }) => (
              <tr key={r.id}>
                <th scope="row">{r.label}</th>
                {counts.map((c, i) => {
                  const p = n ? Math.round((c / n) * 100) : 0;
                  return (
                    <td key={i} style={{ background: `color-mix(in srgb, var(--sun) ${Math.round(p * 0.9)}%, var(--surface-sunken))` }}
                      aria-label={`${cols[i]}: ${p}%, ${plural(c, 'answer')}`}>{p}%</td>
                  );
                })}
                <td className="font-semibold">{avg === null ? '–' : avg.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small m-0 text-ink-muted">{plural(rows.length, 'answer')}. Average: 1 = {cols[0] ?? 'first'}, {cols.length} = {cols[cols.length - 1] ?? 'last'}.</p>
    </div>
  );
}

/** Ranking: items sorted by average position (1 = most important). The bar shows how high it ranks. */
function RankingBars({ q, rows }: { q: Question; rows: ResponseRow[] }) {
  const items = (q.options ?? []).map((o) => o.label);
  const data = items.map((label) => {
    const ranks = rows.map((r) => { const v = r.answers[q.id]; return Array.isArray(v) ? v.indexOf(label) + 1 : 0; }).filter((n) => n > 0);
    const avg = ranks.length ? ranks.reduce((a, b) => a + b, 0) / ranks.length : null;
    const first = ranks.filter((n) => n === 1).length;
    return { label, avg, first };
  }).sort((a, b) => (a.avg ?? 99) - (b.avg ?? 99));
  const n = Math.max(items.length, 2);
  return (
    <div className="grid gap-3">
      {data.map((d, i) => {
        const w = d.avg === null ? 0 : Math.round(((n - d.avg) / (n - 1)) * 100);
        return (
          <div key={d.label} className="fv-bar">
            <span className="truncate" title={d.label}>{i + 1}. {d.label}</span>
            <div className="fv-bar__track" role="img" aria-label={`${d.label}: average position ${d.avg?.toFixed(1) ?? 'none'}, ranked first by ${plural(d.first, 'person', 'people')}`}>
              <div className="fv-bar__fill" style={{ width: `${Math.max(w, d.avg ? 4 : 0)}%`, background: 'var(--violet)' }} />
            </div>
            <span className="fv-bar__pct">{d.avg === null ? '–' : `#${d.avg.toFixed(1)}`}</span>
          </div>
        );
      })}
      <p className="small m-0 text-ink-muted">{plural(rows.length, 'answer')}. The number is the average position: #1 means everyone put it first.</p>
    </div>
  );
}

function ScaleChart({ q, rows }: { q: Question; rows: ResponseRow[] }) {
  const from = q.type === 'opinion_scale' ? 0 : 1;
  const to = q.type === 'opinion_scale' ? 10 : Math.min(10, q.max ?? 5);
  const nums = rows.map((r) => Number(r.answers[q.id])).filter((n) => !Number.isNaN(n));
  const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const data = Array.from({ length: to - from + 1 }, (_, i) => ({ v: String(i + from), n: nums.filter((x) => x === i + from).length }));
  return (
    <div className="grid items-end gap-6 sm:grid-cols-[auto_1fr]">
      <div>
        <div className="display-m text-sun-deep">{avg.toFixed(1)}</div>
        <div className="small text-ink-muted">average of {to}</div>
      </div>
      <div style={{ height: 160 }} role="img" aria-label={`Answers per score: ${data.map((d) => `${d.v}: ${d.n}`).join(', ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <XAxis dataKey="v" axisLine={false} tickLine={false} tick={{ fill: 'var(--ink)', fontSize: 13 }} />
            <Tooltip cursor={{ fill: 'var(--surface-sunken)' }} formatter={(n) => [`${n} answers`, '']} labelFormatter={(l) => `Score ${l}`}
              contentStyle={{ background: 'var(--surface-raised)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)', fontSize: 13 }} />
            <Bar dataKey="n" fill="var(--sun)" radius={[8, 8, 0, 0]} minPointSize={3} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TextList({ q, rows }: { q: Question; rows: ResponseRow[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 3);
  const avg = q.type === 'number' ? rows.map((r) => Number(String(r.answers[q.id]).replace(',', '.'))).filter((n) => !Number.isNaN(n)) : [];
  return (
    <div className="grid">
      {avg.length > 0 && <p className="small m-0 mb-2 text-ink-muted">Average {(avg.reduce((a, b) => a + b, 0) / avg.length).toLocaleString('en-GB', { maximumFractionDigits: 2 })}</p>}
      <ul className={`m-0 list-none p-0 ${all ? 'max-h-[480px] overflow-y-auto' : ''}`}>
        {shown.map((r) => (
          <li key={r.id} className="border-t border-line py-4 text-body">{q.type === 'date' ? fmtDate(String(r.answers[q.id]), true) : answerToText(q, r.answers[q.id])}</li>
        ))}
      </ul>
      {rows.length > 3 && (
        <button type="button" className="link justify-self-start border-0 bg-transparent p-0 pt-2 text-small font-semibold" onClick={() => setAll((a) => !a)}>
          {all ? 'Show fewer' : `Show all ${fmtNumber(rows.length)} answers`}
        </button>
      )}
    </div>
  );
}

export function FileLink({ file }: { file: FileAnswer }) {
  const toast = useToast();
  const open = async () => {
    try { window.open(await signedFileUrl(file.path), '_blank', 'noopener'); } catch { toast.error("Couldn't open the file. Try again."); }
  };
  return (
    <button type="button" className="link inline-flex items-center gap-1 border-0 bg-transparent p-0 text-left text-body" onClick={open}>
      <Download size={16} strokeWidth={1.75} aria-hidden />{file.name}
    </button>
  );
}

function FileList({ q, rows }: { q: Question; rows: ResponseRow[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {rows.slice(0, 20).map((r) => (
        <li key={r.id} className="border-t border-line py-3"><FileLink file={r.answers[q.id] as FileAnswer} /> <span className="small text-ink-muted">· {fmtDate(r.created_at)}</span></li>
      ))}
    </ul>
  );
}

/** Response milestones: a dialog on the crowd pattern at 100, 1,000 and 10,000 responses (DESIGN.md §14). */
function Milestone({ formId, count }: { formId: string; count: number }) {
  const reached = [10000, 1000, 100].find((m) => count >= m);
  const key = `formivo.milestone.${formId}`;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!reached) return;
    try { if (Number(localStorage.getItem(key) || 0) < reached) setOpen(true); } catch { /* ignore */ }
  }, [reached, key]);
  if (!reached) return null;
  const close = () => { try { localStorage.setItem(key, String(reached)); } catch { /* ignore */ } setOpen(false); };
  return (
    <Dialog open={open} onClose={close} actions={<button type="button" className="fv-btn fv-btn--primary" onClick={close}>Nice</button>}>
      <div className="-mx-6 -mt-6 mb-6 h-40 rounded-t-sheet" aria-hidden style={{ backgroundImage: `url("${crowd}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
      <h2 className="title m-0">{fmtNumber(reached)} responses</h2>
      <p className="body m-0 mt-1 text-ink-muted">Your form passed {fmtNumber(reached)} responses. That's a lot of people who finished it.</p>
    </Dialog>
  );
}
