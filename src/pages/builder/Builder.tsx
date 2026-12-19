import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, MoreHorizontal, EyeOff, Lock, Unlock } from 'lucide-react';
import type { FormDoc, FormRow } from '../../types/form';
import { getForm, publishForm, saveDraft, setStatus } from '../../lib/formsApi';
import { friendlyError } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import { Menu, MenuItem } from '../../components/ui/Menu';
import { Skel } from '../../components/ui/Skeleton';
import { ErrorState, Empty } from '../../components/ui/Empty';
import { BuildTab } from './BuildTab';
import { ShareTab } from './ShareTab';
import { PublishDialog } from './PublishDialog';
import { ResponsesTab } from '../../components/responses/ResponsesTab';

export type SaveState = 'saved' | 'saving' | 'error';
export type BuilderTab = 'build' | 'share' | 'responses';

/** Builder `/forms/:id/edit|share|responses` (DESIGN.md §7.5–7.7, screens 03 and 07). */
export default function Builder({ tab }: { tab: BuilderTab }) {
  const { id = '' } = useParams();
  const toast = useToast();
  const nav = useNavigate();
  const [row, setRow] = useState<FormRow | null>(null);
  const [doc, setDoc] = useState<FormDoc | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [save, setSave] = useState<SaveState>('saved');
  const [publishing, setPublishing] = useState(false);
  const [publishedOpen, setPublishedOpen] = useState(false);
  const [headerRight, setHeaderRight] = useState<ReactNode>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const r = await getForm(id);
      if (!r) { setNotFound(true); return; }
      setRow(r); setDoc(r.doc);
    } catch (e) { setLoadError(friendlyError(e)); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  // ---------- Autosave ----------
  // Every change waits 800ms for more typing, then saves the whole draft.
  const latest = useRef<FormDoc | null>(null);
  const timer = useRef<number>();
  const dirty = useRef(false);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current || !latest.current) return;
    dirty.current = false;
    setSave('saving');
    try {
      await saveDraft(id, latest.current);
      setSave(dirty.current ? 'saving' : 'saved');
    } catch {
      dirty.current = true;
      setSave('error');
      timer.current = window.setTimeout(flush, 5000); // try again by itself
    }
  }, [id]);

  const update = useCallback((fn: (d: FormDoc) => FormDoc) => {
    setDoc((d) => {
      if (!d) return d;
      const next = fn(d);
      latest.current = next;
      return next;
    });
    dirty.current = true;
    setSave('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 800);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); flush(); };
  }, [flush]);

  // ---------- Publish ----------
  const hasChanges = useMemo(() => !!doc && !!row && JSON.stringify(doc) !== JSON.stringify(row.published_doc), [doc, row]);
  const live = row?.status === 'published';

  const publish = async () => {
    if (!doc || !row) return;
    if (!doc.questions.some((q) => q.type !== 'statement')) { toast.error('Add at least one question before you publish.'); return; }
    const blank = doc.questions.findIndex((q) => !q.title.trim());
    if (blank >= 0) {
      toast.error(`${doc.questions[blank].type === 'statement' ? 'A statement' : 'A question'} (number ${blank + 1} in the list) has no text yet. Fill it in or delete it, then publish.`);
      return;
    }
    setPublishing(true);
    try {
      dirty.current = false; window.clearTimeout(timer.current);
      const firstTime = !row.published_doc || row.status !== 'published';
      const r = await publishForm(row.id, doc);
      setRow(r); setSave('saved');
      if (firstTime) setPublishedOpen(true); else toast.show('Published');
    } catch (e) { toast.error(friendlyError(e)); } finally { setPublishing(false); }
  };

  const changeStatus = async (status: 'draft' | 'published' | 'closed', message: string) => {
    if (!row) return;
    try { await setStatus(row.id, status); setRow({ ...row, status }); toast.show(message); }
    catch (e) { toast.error(friendlyError(e)); }
  };

  if (notFound) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas p-6">
        <div className="fv-card max-w-[480px]"><Empty title="We can't find this form" action={<Link to="/forms" className="fv-btn fv-btn--primary">Go to your forms</Link>}>It may have been deleted, or it belongs to another account.</Empty></div>
      </main>
    );
  }
  if (loadError) return <main className="grid min-h-screen place-items-center bg-canvas p-6"><div className="fv-card"><ErrorState message={loadError} onRetry={load} /></div></main>;

  const tabs: { id: BuilderTab; label: string; to: string }[] = [
    { id: 'build', label: 'Build', to: `/forms/${id}/edit` },
    { id: 'share', label: 'Share', to: `/forms/${id}/share` },
    { id: 'responses', label: 'Responses', to: `/forms/${id}/responses` },
  ];

  const saveLabel = save === 'saving' ? 'Saving…' : save === 'error' ? "Couldn't save. Trying again…" : 'Saved';
  const statusLabel = row ? { published: 'Published', draft: 'Draft', closed: 'Closed' }[row.status] : '';

  return (
    <div className="flex h-screen flex-col bg-canvas">
      <header className="z-30 flex h-16 flex-none items-center gap-2 border-b border-line bg-surface px-2 sm:gap-3 sm:px-4">
        <button type="button" className="fv-btn fv-btn--ghost fv-btn--icon flex-none" aria-label="Back to your forms" onClick={() => nav('/forms')}><ChevronLeft strokeWidth={1.75} /></button>
        <div className="min-w-0 flex-1 lg:flex-none lg:basis-[280px]">
          {doc ? (
            <div className="flex min-w-0 items-center gap-3">
              <div className="min-w-0">
                <input aria-label="Form title" className="w-full min-w-0 truncate rounded-xs border-0 bg-transparent p-0 font-display text-title text-ink hover:bg-surface-sunken focus:bg-surface-sunken"
                  style={{ fontSize: 18, lineHeight: '24px', fontWeight: 650 }} value={doc.title} maxLength={200}
                  onChange={(e) => update((d) => ({ ...d, title: e.target.value }))}
                  onBlur={() => { if (!doc.title.trim()) update((d) => ({ ...d, title: 'Untitled form' })); }} />
                {tab !== 'responses' && <div className={`fv-save ${save === 'saving' ? 'fv-save--saving' : save === 'error' ? 'fv-save--error' : ''}`} aria-live="polite">{saveLabel}</div>}
              </div>
              {tab === 'responses' && row && <span className={`fv-badge fv-badge--${row.status} flex-none`}>{statusLabel}</span>}
            </div>
          ) : <Skel style={{ height: 36, width: 200 }} />}
        </div>
        <nav aria-label="Form sections" className="mx-auto hidden gap-1 lg:flex">
          {tabs.map((t) => <NavLink key={t.id} to={t.to} className="fv-tab" aria-current={tab === t.id ? 'page' : undefined}>{t.label}</NavLink>)}
        </nav>
        <div className="ml-auto flex flex-none items-center gap-2 lg:ml-0 lg:basis-[280px] lg:justify-end">
          {tab === 'responses' ? headerRight : row && (
            <>
              <Link to={`/forms/${id}/preview`} className="fv-btn fv-btn--secondary fv-btn--sm hidden sm:inline-flex">Preview</Link>
              <button type="button" className={`fv-btn fv-btn--accent fv-btn--sm ${publishing ? 'fv-btn--loading' : ''}`} onClick={publish} disabled={live && !hasChanges}>
                {live ? (hasChanges ? 'Publish changes' : 'Published') : 'Publish'}
              </button>
              {row.published_doc && (
                <Menu label="Publishing options" trigger={(p) => (
                  <button type="button" {...p} className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon" aria-label="Publishing options"><MoreHorizontal strokeWidth={1.75} /></button>
                )}>
                  {(close) => (
                    <>
                      {row.status === 'published' && <MenuItem icon={<Lock strokeWidth={1.75} />} onSelect={() => { close(); changeStatus('closed', 'Form closed'); }}>Close form</MenuItem>}
                      {row.status === 'closed' && <MenuItem icon={<Unlock strokeWidth={1.75} />} onSelect={() => { close(); changeStatus('published', 'Form reopened'); }}>Reopen form</MenuItem>}
                      {row.status !== 'draft' && <MenuItem icon={<EyeOff strokeWidth={1.75} />} onSelect={() => { close(); changeStatus('draft', 'Unpublished'); }}>Unpublish</MenuItem>}
                      {row.status === 'draft' && <MenuItem icon={<Unlock strokeWidth={1.75} />} onSelect={() => { close(); publish(); }}>Publish again</MenuItem>}
                    </>
                  )}
                </Menu>
              )}
            </>
          )}
        </div>
      </header>
      {/* Tabs on small screens */}
      <nav aria-label="Form sections" className="flex flex-none justify-center gap-1 border-b border-line bg-surface py-2 lg:hidden">
        {tabs.map((t) => <NavLink key={t.id} to={t.to} className="fv-tab" aria-current={tab === t.id ? 'page' : undefined}>{t.label}</NavLink>)}
      </nav>

      <div className="min-h-0 flex-1">
        {!doc || !row ? (
          <div className="grid h-full gap-4 p-6 lg:grid-cols-[340px_1fr_340px]" aria-busy="true">
            <Skel style={{ height: 360 }} /><Skel style={{ height: 480 }} /><Skel style={{ height: 360 }} />
          </div>
        ) : tab === 'build' ? (
          <BuildTab doc={doc} update={update} userId={row.owner_id} />
        ) : tab === 'share' ? (
          <ShareTab row={row} doc={doc} onPublish={publish} publishing={publishing} />
        ) : (
          <ResponsesTab row={row} setHeaderRight={setHeaderRight} />
        )}
      </div>

      {row && <PublishDialog open={publishedOpen} slug={row.slug} doc={doc} onClose={() => setPublishedOpen(false)} onShare={() => { setPublishedOpen(false); nav(`/forms/${id}/share`); }} />}
    </div>
  );
}
