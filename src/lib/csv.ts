import type { Answers, FormDoc, MatrixAnswer, ResponseRow } from '../types/form';
import { displayAnswer, quizScore } from './logic';

function cell(v: string): string {
  // Guard against spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Build a CSV with one column per question (statements left out).
 * Likert grids get one column per statement (the chosen answer); rankings get one column per item (its position). */
export function responsesToCsv(doc: FormDoc, rows: ResponseRow[]): string {
  const qs = doc.questions.filter((q) => q.type !== 'statement');
  const cols: { head: string; get: (a: Answers) => string }[] = [];
  for (const q of qs) {
    const title = q.title || 'Untitled';
    if (q.type === 'matrix') {
      for (const r of q.rows ?? []) cols.push({ head: `${title}: ${r.label}`, get: (a) => (a[q.id] as MatrixAnswer | undefined)?.[r.id] ?? '' });
    } else if (q.type === 'ranking') {
      for (const o of q.options ?? []) cols.push({ head: `${title}: ${o.label} (position)`, get: (a) => { const v = a[q.id]; const i = Array.isArray(v) ? v.indexOf(o.label) : -1; return i >= 0 ? String(i + 1) : ''; } });
    } else {
      cols.push({ head: title, get: (a) => displayAnswer(q, a) });
    }
  }
  const quiz = !!doc.settings.quiz && quizScore(doc.questions, {}).total > 0;
  const header = ['Submitted at', ...(quiz ? ['Score'] : []), ...cols.map((c) => c.head)];
  const lines = rows.map((r) => {
    const s = quizScore(doc.questions, r.answers);
    return [
      new Date(r.created_at).toISOString(),
      ...(quiz ? [`${s.score}/${s.total}`] : []),
      ...cols.map((c) => c.get(r.answers)),
    ];
  });
  return '\uFEFF' + [header, ...lines].map((l) => l.map(cell).join(',')).join('\r\n');
}

export function downloadFile(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const safeFileName = (s: string) => (s.trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').toLowerCase() || 'form');
