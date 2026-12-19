import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown, Search, Trash2, X } from 'lucide-react';
import type { FileAnswer, FormDoc, ResponseRow } from '../../types/form';
import { displayAnswer, quizScore } from '../../lib/logic';
import { fmtDateTime, plural } from '../../lib/format';
import { ConfirmDialog } from '../ui/Dialog';
import { FileLink } from './Summary';

type SortKey = 'created_at' | string;

/**
 * Responses table (DESIGN.md §7.7): sticky sortable header, search, small text, 48px rows, a checkbox
 * column with a delete bar, and a 480px side sheet for one response with Previous/Next.
 */
export function ResponsesTable({ doc, rows, onDelete }: { doc: FormDoc; rows: ResponseRow[]; onDelete: (ids: string[]) => Promise<void> }) {
  const qs = doc.questions.filter((q) => q.type !== 'statement');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'created_at', dir: 'desc' });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  const text = (r: ResponseRow, key: SortKey) => (key === 'created_at' ? r.created_at : displayAnswer(qs.find((q) => q.id === key)!, r.answers));

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = term ? rows.filter((r) => qs.some((q) => displayAnswer(q, r.answers).toLowerCase().includes(term))) : rows.slice();
    list.sort((a, b) => {
      const A = text(a, sort.key), B = text(b, sort.key);
      const nA = Number(A), nB = Number(B);
      const c = A !== '' && B !== '' && !Number.isNaN(nA) && !Number.isNaN(nB) ? nA - nB : A.localeCompare(B, 'en', { numeric: true });
      return sort.dir === 'asc' ? c : -c;
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, query, sort, doc]);

  // Drop selections of rows that no longer exist.
  useEffect(() => { setPicked((p) => new Set([...p].filter((id) => rows.some((r) => r.id === id)))); }, [rows]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  const allPicked = visible.length > 0 && visible.every((r) => picked.has(r.id));
  const openIdx = openId ? visible.findIndex((r) => r.id === openId) : -1;
  const open = openIdx >= 0 ? visible[openIdx] : null;

  const doDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    await onDelete(confirm);
    setBusy(false);
    if (openId && confirm.includes(openId)) setOpenId(null);
    setPicked(new Set());
    setConfirm(null);
  };

  const SortIcon = ({ k }: { k: SortKey }) => sort.key !== k ? <ChevronsUpDown size={14} strokeWidth={1.75} aria-hidden /> : sort.dir === 'asc' ? <ChevronUp size={14} strokeWidth={1.75} aria-hidden /> : <ChevronDown size={14} strokeWidth={1.75} aria-hidden />;
  const ariaSort = (k: SortKey) => (sort.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="fv-search w-full max-w-[360px]">
          <Search strokeWidth={1.75} aria-hidden />
          <input className="fv-input" type="search" placeholder="Search answers" aria-label="Search answers" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <span className="small text-ink-muted" aria-live="polite">{plural(visible.length, 'response')}</span>
      </div>

      {picked.size > 0 && (
        <div className="flex items-center gap-3 rounded-pill bg-ink px-4 py-2 text-ink-inverse" role="region" aria-label="Selected responses">
          <span className="body-strong">{plural(picked.size, 'response')} selected</span>
          <button type="button" className="fv-btn fv-btn--sm ml-auto" style={{ background: 'var(--danger)', color: 'var(--on-danger)' }} onClick={() => setConfirm([...picked])}>
            <Trash2 strokeWidth={1.75} aria-hidden />Delete {plural(picked.size, 'response')}
          </button>
          <button type="button" className="fv-btn fv-btn--sm fv-btn--icon" style={{ color: 'var(--ink-inverse)', background: 'transparent' }} aria-label="Clear selection" onClick={() => setPicked(new Set())}><X strokeWidth={1.75} /></button>
        </div>
      )}

      <div className="fv-card overflow-auto p-0" style={{ maxHeight: 'calc(100vh - 260px)' }}>
        {visible.length === 0 ? (
          <div className="fv-empty"><h3>No responses match</h3><p>Try another word.</p></div>
        ) : (
          <table className="fv-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}>
                  <input type="checkbox" className="fv-checkbox" aria-label="Select all responses" checked={allPicked}
                    onChange={() => setPicked(allPicked ? new Set() : new Set(visible.map((r) => r.id)))} />
                </th>
                <th aria-sort={ariaSort('created_at')}>
                  <button type="button" className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-semibold text-ink-muted" onClick={() => toggleSort('created_at')}>Submitted <SortIcon k="created_at" /></button>
                </th>
                {qs.map((q) => (
                  <th key={q.id} aria-sort={ariaSort(q.id)}>
                    <button type="button" className="inline-flex max-w-[240px] cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-semibold text-ink-muted" onClick={() => toggleSort(q.id)} title={q.title}>
                      <span className="truncate">{q.title || 'Untitled'}</span><SortIcon k={q.id} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} onClick={() => setOpenId(r.id)} aria-selected={picked.has(r.id)}>
                  <td onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" className="fv-checkbox" aria-label={`Select response from ${fmtDateTime(r.created_at)}`} checked={picked.has(r.id)}
                      onChange={() => setPicked((p) => { const n = new Set(p); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} />
                  </td>
                  <td>
                    <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-small text-ink underline-offset-2 hover:underline" onClick={(e) => { e.stopPropagation(); setOpenId(r.id); }}>
                      {fmtDateTime(r.created_at)}
                    </button>
                  </td>
                  {qs.map((q) => <td key={q.id} title={displayAnswer(q, r.answers)}>{displayAnswer(q, r.answers)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {open && (
        <ResponseSheet doc={doc} r={open} index={openIdx} total={visible.length}
          onPrev={() => setOpenId(visible[openIdx - 1]?.id ?? openId)} onNext={() => setOpenId(visible[openIdx + 1]?.id ?? openId)}
          onClose={() => setOpenId(null)} onDelete={() => setConfirm([open.id])} />
      )}

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={doDelete} busy={busy}
        title={confirm && confirm.length > 1 ? `Delete ${confirm.length} responses?` : 'Delete this response?'}
        body="Deleted responses can't be brought back." confirmLabel="Delete" />
    </div>
  );
}

function ResponseSheet({ doc, r, index, total, onPrev, onNext, onClose, onDelete }: {
  doc: FormDoc; r: ResponseRow; index: number; total: number; onPrev: () => void; onNext: () => void; onClose: () => void; onDelete: () => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const score = doc.settings.quiz ? quizScore(doc.questions, r.answers) : null;
  const qs = doc.questions.filter((q) => q.type !== 'statement');
  return (
    <div className="fixed inset-0 z-40 bg-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside role="dialog" aria-modal="true" aria-labelledby="sheet-title"
        className="absolute bottom-0 right-0 top-0 flex w-full max-w-[480px] flex-col bg-surface shadow-float" style={{ animation: 'fv-side-in var(--dur-base) var(--ease-out)' }}>
        <header className="flex items-center gap-2 border-b border-line p-4">
          <div className="min-w-0 flex-1">
            <h2 id="sheet-title" className="title m-0">Response {index + 1} of {total}</h2>
            <p className="small m-0 text-ink-muted">{fmtDateTime(r.created_at)}{r.duration_ms ? ` · took ${Math.max(1, Math.round(r.duration_ms / 60000))} min` : ''}{score && score.total > 0 ? ` · score ${score.score} of ${score.total}` : ''}</p>
          </div>
          <button type="button" className="fv-btn fv-btn--ghost fv-btn--icon" aria-label="Close" onClick={onClose} autoFocus><X strokeWidth={1.75} /></button>
        </header>
        <dl className="m-0 flex-1 overflow-y-auto p-6">
          {qs.map((q, i) => {
            const v = r.answers[q.id];
            return (
              <div key={q.id} className="border-b border-line py-4 first:pt-0 last:border-0">
                <dt className="small text-ink-muted">{i + 1}. {q.title || 'Untitled'}</dt>
                <dd className="m-0 mt-1 whitespace-pre-wrap text-body">
                  {q.type === 'file_upload' && v && typeof v === 'object' && !Array.isArray(v)
                    ? <FileLink file={v as FileAnswer} />
                    : displayAnswer(q, r.answers) || <span className="text-ink-muted">No answer</span>}
                </dd>
              </div>
            );
          })}
        </dl>
        <footer className="flex items-center gap-2 border-t border-line p-4">
          <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm" onClick={onDelete}><Trash2 strokeWidth={1.75} aria-hidden />Delete</button>
          <div className="ml-auto flex gap-2">
            <button type="button" className="fv-btn fv-btn--secondary fv-btn--sm" onClick={onPrev} disabled={index <= 0}><ChevronLeft strokeWidth={1.75} aria-hidden />Previous</button>
            <button type="button" className="fv-btn fv-btn--secondary fv-btn--sm" onClick={onNext} disabled={index >= total - 1}>Next<ChevronRight strokeWidth={1.75} aria-hidden /></button>
          </div>
        </footer>
      </aside>
    </div>
  );
}
