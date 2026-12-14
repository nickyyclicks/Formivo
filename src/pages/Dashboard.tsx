import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, ExternalLink, Link2, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AdSlot, AD_SLOTS, useAdActive } from '../components/AdSlot';
import { Dialog, ConfirmDialog } from '../components/ui/Dialog';
import { Menu, MenuItem } from '../components/ui/Menu';
import { FieldStack, coloursOf } from '../components/ui/FieldStack';
import { Empty, ErrorState } from '../components/ui/Empty';
import { Skel } from '../components/ui/Skeleton';
import { Field } from '../components/ui/Field';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { createForm, deleteForm, duplicateForm, listForms, renameForm } from '../lib/formsApi';
import { blankDoc } from '../lib/defaults';
import { TEMPLATES, templateById } from '../lib/templates';
import { editedLabel, fmtDate, plural } from '../lib/format';
import { friendlyError, publicFormUrl } from '../lib/supabase';
import type { FormRow, FormStatus } from '../types/form';
import emptyArt from '../assets/illustrations/empty-forms.svg';

type Filter = 'all' | FormStatus;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All forms' }, { id: 'published', label: 'Published' }, { id: 'draft', label: 'Drafts' }, { id: 'closed', label: 'Closed' },
];

/** Dashboard `/forms` (DESIGN.md §7.4, screen 02). */
export default function Dashboard() {
  const { user, profile, updateProfile } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const adOn = useAdActive(AD_SLOTS.dashboard);
  // The ad gets its own 300px column only on wide screens and only when an ad will really show.
  const wide = useMediaQuery('(min-width: 1280px)') && adOn;

  const [forms, setForms] = useState<FormRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<FormRow | null>(null);
  const [deleting, setDeleting] = useState<FormRow | null>(null);
  const pendingDeletes = useRef(new Map<string, number>());

  const load = useCallback(async () => {
    setError(null);
    try { setForms(await listForms()); } catch (e) { setError(friendlyError(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // Finish any delete still waiting for its Undo window when leaving the page.
  useEffect(() => {
    const flush = () => pendingDeletes.current.forEach((t, id) => { window.clearTimeout(t); deleteForm(id).catch(() => undefined); });
    window.addEventListener('beforeunload', flush);
    return () => { window.removeEventListener('beforeunload', flush); flush(); };
  }, []);

  const create = useCallback(async (templateId: string | null) => {
    if (!user) return;
    setCreating(templateId ?? 'blank');
    try {
      const t = templateId ? templateById(templateId) : null;
      const row = await createForm(user.id, t ? t.build() : blankDoc());
      if (profile && !profile.onboarded) updateProfile({ onboarded: true }).catch(() => undefined);
      nav(`/forms/${row.id}/edit`);
    } catch (e) {
      toast.error(friendlyError(e));
      setCreating(null);
    }
  }, [user, profile, updateProfile, nav, toast]);

  // Coming from a template link on the landing page: create it straight away.
  const templateParam = params.get('template');
  useEffect(() => {
    if (templateParam && templateById(templateParam) && user) {
      setParams({}, { replace: true });
      create(templateParam);
    }
  }, [templateParam, user, create, setParams]);

  // Onboarding: one dialog after first sign-up (DESIGN.md §7.3).
  const onboarding = !!profile && !profile.onboarded && forms !== null && forms.length === 0 && !templateParam;

  const duplicate = async (f: FormRow) => {
    if (!user) return;
    try {
      const copy = await duplicateForm(user.id, f);
      setForms((list) => (list ? [copy, ...list] : [copy]));
      toast.show('Form duplicated', { action: { label: 'Open copy', onClick: () => nav(`/forms/${copy.id}/edit`) } });
    } catch (e) { toast.error(friendlyError(e)); }
  };

  const copyLink = async (f: FormRow) => {
    if (f.status === 'draft' && !f.published_doc) { toast.show('Publish the form first, then share its link'); return; }
    try { await navigator.clipboard.writeText(publicFormUrl(f.slug)); toast.show('Link copied'); }
    catch { toast.error("Couldn't copy. Select the link on the Share tab instead."); }
  };

  // Delete with a 6 second Undo (DESIGN.md §5 toast).
  const confirmDelete = () => {
    const f = deleting;
    if (!f) return;
    setDeleting(null);
    setForms((list) => list?.filter((x) => x.id !== f.id) ?? null);
    const timer = window.setTimeout(async () => {
      pendingDeletes.current.delete(f.id);
      try { await deleteForm(f.id); } catch (e) { toast.error(friendlyError(e)); load(); }
    }, 6000);
    pendingDeletes.current.set(f.id, timer);
    toast.show('Form deleted', {
      duration: 6000,
      action: { label: 'Undo', onClick: () => {
        window.clearTimeout(pendingDeletes.current.get(f.id)); pendingDeletes.current.delete(f.id);
        setForms((list) => (list ? [f, ...list].sort((a, b) => b.updated_at.localeCompare(a.updated_at)) : [f]));
      } },
    });
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (forms ?? []).filter((f) => (filter === 'all' || f.status === filter) && (!q || f.title.toLowerCase().includes(q)));
  }, [forms, filter, query]);

  const totalResponses = (forms ?? []).reduce((s, f) => s + f.response_count, 0);

  const search = (
    <div className="fv-search hidden w-full max-w-[420px] sm:block">
      <Search strokeWidth={1.75} aria-hidden />
      <input className="fv-input" type="search" placeholder="Search forms" aria-label="Search forms" value={query} onChange={(e) => setQuery(e.target.value)} />
    </div>
  );

  const ad = <AdSlot id={AD_SLOTS.dashboard} />;

  return (
    <AppShell search={search}>
      <main className="mx-auto max-w-app px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="display-m m-0">Your forms</h1>
            <p className="small m-0 mt-1 text-ink-muted">
              {forms ? `${plural(forms.length, 'form')}, ${plural(totalResponses, 'response')} in total` : ' '}
            </p>
          </div>
          <button type="button" className="fv-btn fv-btn--primary" onClick={() => setNewOpen(true)}><Plus strokeWidth={1.75} aria-hidden />New form</button>
        </div>

        <div className="fv-search mt-4 sm:hidden">
          <Search strokeWidth={1.75} aria-hidden />
          <input className="fv-input" type="search" placeholder="Search forms" aria-label="Search forms" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter forms">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className="fv-chip fv-chip--filter" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>

        <div className={`mt-6 grid gap-5 ${wide ? 'grid-cols-[1fr_300px]' : ''}`}>
          <div>
            {error ? (
              <div className="fv-card"><ErrorState message={error} onRetry={load} /></div>
            ) : forms === null ? (
              <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }} aria-busy="true">
                {Array.from({ length: 6 }, (_, i) => <Skel key={i} style={{ height: 220, borderRadius: 'var(--radius-card)' }} />)}
              </div>
            ) : forms.length === 0 ? (
              <div className="fv-card">
                <Empty art={<img src={emptyArt} alt="" width={240} height={180} />} title="Make your first form"
                  action={<button type="button" className="fv-btn fv-btn--primary" onClick={() => setNewOpen(true)}><Plus strokeWidth={1.75} aria-hidden />New form</button>}>
                  Start blank or from a template. It's free, with no limit on forms or answers.
                </Empty>
              </div>
            ) : visible.length === 0 ? (
              <div className="fv-card">
                <Empty title="No forms match" action={<button type="button" className="fv-btn fv-btn--secondary" onClick={() => { setQuery(''); setFilter('all'); }}>Show all forms</button>}>
                  Try another word, or show all your forms.
                </Empty>
              </div>
            ) : (
              <ul className="m-0 grid list-none gap-5 p-0" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
                {visible.map((f, i) => (
                  <FormCardItem key={f.id} f={f} showAdAfter={!wide && i === 5} ad={ad}
                    onDuplicate={duplicate} onRename={setRenaming} onDelete={setDeleting} onCopy={copyLink} />
                ))}
              </ul>
            )}
            {/* Fewer than 6 cards on narrow screens: the ad goes after the list. */}
            {!wide && forms && visible.length > 0 && visible.length < 6 && <div className="mt-5">{ad}</div>}
          </div>
          {wide && <div>{ad}</div>}
        </div>
      </main>

      <NewFormDialog open={newOpen || onboarding} onboarding={onboarding && !newOpen} creating={creating}
        onClose={() => { setNewOpen(false); if (onboarding) updateProfile({ onboarded: true }).catch(() => undefined); }}
        onPick={create} />

      <RenameDialog form={renaming} onClose={() => setRenaming(null)} onSaved={(id, title) => {
        setForms((list) => list?.map((x) => (x.id === id ? { ...x, title, doc: { ...x.doc, title } } : x)) ?? null);
        toast.show('Form renamed');
      }} />

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} confirmLabel="Delete"
        title="Delete this form?"
        body={deleting ? `Delete ${deleting.title} and its ${plural(deleting.response_count, 'response')}? This can't be undone.` : ''} />
    </AppShell>
  );
}

function FormCardItem({ f, showAdAfter, ad, onDuplicate, onRename, onDelete, onCopy }: {
  f: FormRow; showAdAfter: boolean; ad: React.ReactNode;
  onDuplicate: (f: FormRow) => void; onRename: (f: FormRow) => void; onDelete: (f: FormRow) => void; onCopy: (f: FormRow) => void;
}) {
  const nav = useNavigate();
  const statusLabel = { published: 'Published', draft: 'Draft', closed: 'Closed' }[f.status];
  return (
    <>
      <li className="relative">
        <Link to={`/forms/${f.id}/edit`} className="fv-formcard h-full">
          <FieldStack colours={coloursOf(f.doc.questions)} />
          <div className="grid content-start gap-2">
            <h2 className="fv-formcard__title pr-8">{f.title}</h2>
            <span><span className={`fv-badge fv-badge--${f.status}`}>{statusLabel}</span></span>
          </div>
          {f.response_count === 0 && f.status === 'draft' ? (
            <div className="grid gap-1">
              <span className="fv-formcard__count">No responses yet</span>
              <span className="small text-ink-muted">{editedLabel(f.updated_at)}</span>
            </div>
          ) : (
            <div className="fv-formcard__meta">
              <span className="fv-formcard__count">{f.response_count === 0 ? 'No responses yet' : plural(f.response_count, 'response')}</span>
              <span>{f.status === 'closed' ? `Closed ${fmtDate(f.updated_at)}` : editedLabel(f.updated_at)}</span>
            </div>
          )}
        </Link>
        <div className="absolute right-3 top-3">
          <Menu label={`Actions for ${f.title}`} trigger={(p) => (
            <button type="button" {...p} className="fv-btn fv-btn--secondary fv-btn--sm fv-btn--icon" aria-label={`Actions for ${f.title}`}><MoreHorizontal strokeWidth={1.75} /></button>
          )}>
            {(close) => (
              <>
                <MenuItem icon={<ExternalLink strokeWidth={1.75} />} onSelect={() => { close(); nav(`/forms/${f.id}/edit`); }}>Open</MenuItem>
                <MenuItem icon={<Copy strokeWidth={1.75} />} onSelect={() => { close(); onDuplicate(f); }}>Duplicate</MenuItem>
                <MenuItem icon={<Pencil strokeWidth={1.75} />} onSelect={() => { close(); onRename(f); }}>Rename</MenuItem>
                <MenuItem icon={<Link2 strokeWidth={1.75} />} onSelect={() => { close(); onCopy(f); }}>Copy link</MenuItem>
                <div className="fv-menu__sep" />
                <MenuItem danger icon={<Trash2 strokeWidth={1.75} />} onSelect={() => { close(); onDelete(f); }}>Delete</MenuItem>
              </>
            )}
          </Menu>
        </div>
      </li>
      {showAdAfter && <li style={{ gridColumn: '1 / -1' }}>{ad}</li>}
    </>
  );
}

export function NewFormDialog({ open, onboarding, creating, onClose, onPick }: {
  open: boolean; onboarding: boolean; creating: string | null; onClose: () => void; onPick: (templateId: string | null) => void;
}) {
  const stacks = useMemo(() => Object.fromEntries(TEMPLATES.map((t) => [t.id, coloursOf(t.build().questions)])), []);
  return (
    <Dialog open={open} onClose={onClose} wide title={onboarding ? 'What will you make first?' : 'New form'}
      actions={<button type="button" className="fv-btn fv-btn--ghost" onClick={onClose}>{onboarding ? 'Skip for now' : 'Cancel'}</button>}>
      <p className="body m-0 mb-5 text-ink-muted">{onboarding ? 'Pick a template to start from. You can change everything later.' : 'Start blank, or from a template you can change.'}</p>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 md:grid-cols-3">
        <li>
          <button type="button" className={`fv-formcard h-full w-full cursor-pointer text-left ${creating === 'blank' ? 'opacity-60' : ''}`} style={{ minHeight: 0 }} disabled={!!creating} onClick={() => onPick(null)}>
            <div className="fv-formcard__stack grid place-items-center bg-surface-sunken" style={{ minHeight: 68 }}><Plus strokeWidth={1.75} aria-hidden /></div>
            <span className="fv-formcard__title">{creating === 'blank' ? 'Creating…' : 'Start blank'}</span>
          </button>
        </li>
        {TEMPLATES.map((t) => (
          <li key={t.id}>
            <button type="button" className={`fv-formcard h-full w-full cursor-pointer text-left ${creating === t.id ? 'opacity-60' : ''}`} style={{ minHeight: 0 }} disabled={!!creating} onClick={() => onPick(t.id)}>
              <FieldStack colours={stacks[t.id]} />
              <span className="grid gap-1">
                <span className="fv-formcard__title">{creating === t.id ? 'Creating…' : t.name}</span>
                <span className="small text-ink-muted">{t.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function RenameDialog({ form, onClose, onSaved }: { form: FormRow | null; onClose: () => void; onSaved: (id: string, title: string) => void }) {
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (form) { setTitle(form.title); setErr(null); } }, [form]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const t = title.trim();
    if (!t) { setErr('Give the form a name.'); return; }
    setBusy(true);
    try { await renameForm(form, t); onSaved(form.id, t); onClose(); } catch (x) { setErr(friendlyError(x)); } finally { setBusy(false); }
  };
  return (
    <Dialog open={!!form} onClose={onClose} title="Rename form">
      <form onSubmit={save} className="grid gap-6" noValidate>
        <Field id="rename" label="Form name" error={err}>
          <input id="rename" className="fv-input" value={title} maxLength={200} autoFocus onChange={(e) => setTitle(e.target.value)} aria-invalid={!!err || undefined} aria-describedby={err ? 'rename-err' : undefined} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="fv-btn fv-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className={`fv-btn fv-btn--primary ${busy ? 'fv-btn--loading' : ''}`}>Rename</button>
        </div>
      </form>
    </Dialog>
  );
}

