import type { FormDoc, ResponseRow } from '../types/form';
import { displayAnswer, quizScore } from './logic';

function cell(v: string): string {
  // Guard against spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Build a CSV with one column per question (statements left out). */
export function responsesToCsv(doc: FormDoc, rows: ResponseRow[]): string {
  const qs = doc.questions.filter((q) => q.type !== 'statement');
  const quiz = !!doc.settings.quiz && quizScore(doc.questions, {}).total > 0;
  const header = ['Submitted at', ...(quiz ? ['Score'] : []), ...qs.map((q) => q.title || 'Untitled')];
  const lines = rows.map((r) => {
    const s = quizScore(doc.questions, r.answers);
    return [
      new Date(r.created_at).toISOString(),
      ...(quiz ? [`${s.score}/${s.total}`] : []),
      ...qs.map((q) => displayAnswer(q, r.answers)),
    ];
  });
  return '﻿' + [header, ...lines].map((l) => l.map(cell).join(',')).join('\r\n');
}

export function downloadFile(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const safeFileName = (s: string) => (s.trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').toLowerCase() || 'form');
