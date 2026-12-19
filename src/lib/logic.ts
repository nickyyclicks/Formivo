import type { AnswerValue, Answers, FileAnswer, FileKind, LogicRule, MatrixAnswer, Question, QuestionType } from '../types/form';

/** Question types that can have a correct answer in a quiz. */
export const QUIZ_TYPES: QuestionType[] = ['multiple_choice', 'dropdown', 'yes_no'];

/** The answer value that counts as correct, or null when none is set. */
export function correctAnswer(q: Question): string | null {
  if (!q.correct || !QUIZ_TYPES.includes(q.type)) return null;
  if (q.type === 'yes_no') return q.correct === 'yes' || q.correct === 'no' ? q.correct : null;
  return q.options?.find((o) => o.id === q.correct)?.label ?? null;
}

/** Quiz score: how many marked questions were answered correctly. Skipped counts as wrong. */
export function quizScore(questions: Question[], answers: Answers): { score: number; total: number } {
  let score = 0; let total = 0;
  for (const q of questions) {
    const c = correctAnswer(q);
    if (c === null) continue;
    total += 1;
    if (answers[q.id] === c) score += 1;
  }
  return { score, total };
}

/** Allowed file types for an upload question. */
export const FILE_KINDS: Record<FileKind, { label: string; accept?: string; exts?: string[]; error?: string }> = {
  any: { label: 'Any file' },
  documents: { label: 'Documents (PDF, Word)', accept: '.pdf,.doc,.docx,.odt,.rtf,.txt', exts: ['pdf', 'doc', 'docx', 'odt', 'rtf', 'txt'], error: 'Choose a PDF or Word file.' },
  images: { label: 'Images (JPG, PNG, GIF, WebP)', accept: 'image/*', exts: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif'], error: 'Choose an image: JPG, PNG, GIF or WebP.' },
};

export function fileAllowed(kind: FileKind | undefined, name: string): boolean {
  const exts = FILE_KINDS[kind ?? 'any'].exts;
  if (!exts) return true;
  const ext = name.toLowerCase().split('.').pop() ?? '';
  return exts.includes(ext);
}

/** Turn any answer into plain text (for logic, CSV and the table). */
export function answerToText(q: Question | undefined, v: AnswerValue | undefined): string {
  if (v === null || v === undefined || v === '') return '';
  if (q?.type === 'matrix' && typeof v === 'object' && !Array.isArray(v)) {
    const m = v as MatrixAnswer;
    return (q.rows ?? []).filter((r) => m[r.id]).map((r) => `${r.label}: ${m[r.id]}`).join('; ');
  }
  if (q?.type === 'ranking' && Array.isArray(v)) return v.map((x, i) => `${i + 1}. ${x}`).join(', ');
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'object') return (v as FileAnswer).name ?? '';
  if (q?.type === 'yes_no') return v === 'yes' ? 'Yes' : v === 'no' ? 'No' : String(v);
  return String(v);
}

export function isEmptyAnswer(v: AnswerValue | undefined): boolean {
  if (v && typeof v === 'object' && !Array.isArray(v) && !('path' in v)) return Object.keys(v).length === 0;
  return v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
}

/** Does one logic rule match the given answer? Comparisons ignore case. */
export function ruleMatches(q: Question, rule: LogicRule, v: AnswerValue | undefined): boolean {
  if (isEmptyAnswer(v)) return rule.op === 'is_not';
  const want = rule.value.trim().toLowerCase();
  const values = Array.isArray(v) ? v.map((x) => x.toLowerCase()) : [answerToText(q, v).toLowerCase()];
  switch (rule.op) {
    case 'is': return values.includes(want);
    case 'is_not': return !values.includes(want);
    case 'contains': return values.some((x) => x.includes(want));
  }
}

/** Where to go after question `q`: a question id, 'end', or null for "the next question". */
export function nextTarget(q: Question, v: AnswerValue | undefined): string | null {
  for (const rule of q.logic ?? []) {
    if (!rule.target) continue;
    if (ruleMatches(q, rule, v)) return rule.target;
  }
  return null;
}

/**
 * The questions a respondent will actually see, given the answers so far.
 * Walks from the first question, following logic jumps. A jump can only go forward,
 * which also protects against loops. Used for one-at-a-time navigation, progress,
 * and to hide skipped questions in classic mode.
 */
export function computePath(questions: Question[], answers: Answers): Question[] {
  const path: Question[] = [];
  let i = 0;
  while (i < questions.length) {
    const q = questions[i];
    path.push(q);
    const t = nextTarget(q, answers[q.id]);
    if (t === 'end') break;
    if (t) {
      const j = questions.findIndex((x) => x.id === t);
      i = j > i ? j : i + 1;
    } else i += 1;
  }
  return path;
}

/** Validate one answer. Returns an error message that says what to do, or null. */
export function validateAnswer(q: Question, v: AnswerValue | undefined): string | null {
  if (q.type === 'statement') return null;
  if (isEmptyAnswer(v)) {
    if (!q.required) return null;
    if (q.type === 'file_upload') return 'Add a file to continue.';
    if (q.type === 'matrix') return 'Answer every row to continue.';
    if (q.type === 'ranking') return 'Put every item in order to continue. Tap them from most to least important.';
    return 'Answer this question to continue.';
  }
  const s = typeof v === 'string' ? v.trim() : '';
  switch (q.type) {
    case 'email': {
      if (!s.includes('@')) return 'Add an @, like name@example.nl.';
      const [, domain = ''] = s.split('@');
      if (!domain.includes('.') || domain.endsWith('.')) return 'Add the part after the dot, like .nl.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return 'Check the email address, like name@example.nl.';
      return null;
    }
    case 'url': {
      const host = s.replace(/^https?:\/\//i, '').split('/')[0];
      if (!host.includes('.') || host.endsWith('.')) return 'Add the part after the dot, like .nl.';
      if (/\s/.test(s)) return 'Remove the spaces from the web address.';
      return null;
    }
    case 'phone': {
      const digits = s.replace(/[^\d]/g, '');
      if (!/^[+\d\s().-]+$/.test(s)) return 'Use only numbers, spaces and +.';
      if (digits.length < 6) return 'Add the full phone number, like +31 6 1234 5678.';
      if (digits.length > 15) return 'That number is too long. Check it and try again.';
      return null;
    }
    case 'number': {
      const n = Number(s.replace(',', '.'));
      if (s === '' || Number.isNaN(n)) return 'Type a number, like 42.';
      if (q.min !== undefined && q.min !== null && n < q.min) return `Type a number of ${q.min} or more.`;
      if (q.max !== undefined && q.max !== null && n > q.max) return `Type a number of ${q.max} or less.`;
      return null;
    }
    case 'short_text':
    case 'long_text':
      if (q.max && s.length > q.max) return `Keep it to ${q.max} characters or fewer.`;
      return null;
    case 'matrix': {
      const m = (v ?? {}) as MatrixAnswer;
      if (q.required && (q.rows ?? []).some((r) => !m[r.id])) return 'Answer every row to continue.';
      return null;
    }
    case 'ranking': {
      const n = Array.isArray(v) ? v.length : 0;
      if (q.required && n < (q.options ?? []).length) return 'Put every item in order to continue. Tap them from most to least important.';
      return null;
    }
    case 'checkboxes': {
      const n = Array.isArray(v) ? v.length : 0;
      if (q.min && n < q.min) return `Pick at least ${q.min}.`;
      if (q.max && n > q.max) return `Pick ${q.max} at most.`;
      return null;
    }
    default:
      return null;
  }
}

/** Shuffle with a stable seed so options don't jump around on every render. */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Key under which the typed "Other" text is stored next to the choice itself. */
export const otherKey = (questionId: string) => `${questionId}__other`;

/** Human-readable answer including the "Other" text, for tables, CSV and the response sheet. */
export function displayAnswer(q: Question, answers: Answers): string {
  const v = answers[q.id];
  const other = answers[otherKey(q.id)];
  const base = answerToText(q, v);
  if (other && typeof other === 'string' && other.trim()) {
    return base.replace(/\bOther\b/, `Other: ${other.trim()}`);
  }
  return base;
}

/** Rough time to fill in, for "Takes about 2 minutes". */
export function estimateMinutes(questions: Question[]): number {
  const secs = questions.reduce((s, q) => s + (q.type === 'long_text' || q.type === 'file_upload' ? 40 : q.type === 'statement' ? 8
    : q.type === 'matrix' ? 6 * Math.max(1, q.rows?.length ?? 1) : q.type === 'ranking' ? 5 * Math.max(1, q.options?.length ?? 1) : 15), 0);
  return Math.max(1, Math.round(secs / 60));
}
