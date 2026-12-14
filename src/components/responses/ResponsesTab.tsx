import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Download } from 'lucide-react';
import type { FormRow, ResponseRow } from '../../types/form';
import { deleteResponses, listResponses } from '../../lib/formsApi';
import { responsesToCsv, downloadFile, safeFileName } from '../../lib/csv';
import { friendlyError, publicFormUrl } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import { Skel } from '../ui/Skeleton';
import { Empty, ErrorState } from '../ui/Empty';
import { FieldStack, coloursOf } from '../ui/FieldStack';
import { Summary } from './Summary';
import { ResponsesTable } from './ResponsesTable';

/** Responses (DESIGN.md §7.7, screen 07): pill switch Summary / Table, and Export CSV in the header. */
export function ResponsesTab({ row, setHeaderRight }: { row: FormRow; setHeaderRight: (n: ReactNode) => void }) {
  const toast = useToast();
  const [view, setView] = useState<'summary' | 'table'>('summary');
  const [rows, setRows] = useState<ResponseRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Summaries use the live version of the form (what people answered), falling back to the draft.
  const doc = row.published_doc ?? row.doc;

  const load = useCallback(async () => {
    setError(null);
    try { setRows(await listResponses(row.id)); } catch (e) { setError(friendlyError(e)); }
  }, [row.id]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const exportCsv = () => {
      if (!rows?.length) { toast.show('No responses to export yet'); return; }
      downloadFile(`${safeFileName(row.title)}-responses.csv`, responsesToCsv(doc, rows), 'text/csv;charset=utf-8');
      toast.show('CSV exported');
    };
    setHeaderRight(
      <button type="button" className="fv-btn fv-btn--secondary fv-btn--sm" onClick={exportCsv} disabled={!rows}>
        <Download strokeWidth={1.75} aria-hidden /><span className="hidden sm:inline">Export CSV</span>
      </button>,
    );
    return () => setHeaderRight(null);
  }, [rows, doc, row.title, setHeaderRight, toast]);

  const remove = async (ids: string[]) => {
    try {
      await deleteResponses(ids);
      setRows((r) => r?.filter((x) => !ids.includes(x.id)) ?? null);
      toast.show(ids.length === 1 ? 'Response deleted' : `${ids.length} responses deleted`);
    } catch (e) { toast.error(friendlyError(e)); }
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(publicFormUrl(row.slug)); toast.show('Link copied'); } catch { toast.error("Couldn't copy the link."); }
  };

  return (
    <div className="h-full overflow-y-auto">
      <main className="mx-auto max-w-app px-4 py-6 md:px-8">
        <div className="mb-6 flex gap-2" role="tablist" aria-label="Responses view">
          <button type="button" role="tab" aria-selected={view === 'summary'} className="fv-chip fv-chip--filter" aria-pressed={view === 'summary'} onClick={() => setView('summary')}>Summary</button>
          <button type="button" role="tab" aria-selected={view === 'table'} className="fv-chip fv-chip--filter" aria-pressed={view === 'table'} onClick={() => setView('table')}>Table</button>
        </div>

        {error ? (
          <div className="fv-card"><ErrorState message={error} onRetry={load} /></div>
        ) : rows === null ? (
          <div className="grid gap-5" aria-busy="true">
            <div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((i) => <Skel key={i} style={{ height: 130, borderRadius: 'var(--radius-card)' }} />)}</div>
            <Skel style={{ height: 260, borderRadius: 'var(--radius-card)' }} />
          </div>
        ) : rows.length === 0 && view === 'table' ? (
          <div className="fv-card">
            <Empty art={<FieldStack pill="stack" colours={coloursOf(doc.questions)} className="w-40" />} title="No responses yet"
              action={row.published_doc ? <button type="button" className="fv-btn fv-btn--primary" onClick={copyLink}>Copy link</button> : undefined}>
              {row.published_doc ? 'Share your link to get the first one.' : 'Publish your form, then share the link to get the first one.'}
            </Empty>
          </div>
        ) : view === 'summary' ? (
          <Summary row={row} doc={doc} rows={rows} onCopyLink={copyLink} />
        ) : (
          <ResponsesTable doc={doc} rows={rows} onDelete={remove} />
        )}
      </main>
    </div>
  );
}
