import { useMemo, useState } from 'react';
import { ListTree, SlidersHorizontal, X } from 'lucide-react';
import type { FormDoc, Question, QuestionType } from '../../types/form';
import { newQuestion } from '../../lib/defaults';
import { randomId } from '../../lib/id';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useToast } from '../../hooks/useToast';
import { FormRenderer, type PreviewTarget } from '../../components/runtime/FormRenderer';
import { Outline } from './Outline';
import { QuestionEditor, ScreenEditor } from './QuestionEditor';
import { LogicEditor } from './LogicEditor';
import { ThemeEditor } from './ThemeEditor';
import { SettingsEditor } from './SettingsEditor';

export type Selection = 'welcome' | 'thankyou' | string;
type PanelTab = 'question' | 'logic' | 'theme' | 'settings';

/** Build tab: outline (340px), live preview (centre), settings panel (340px). Under 1024px: bottom sheets. */
export function BuildTab({ doc, update, userId }: { doc: FormDoc; update: (fn: (d: FormDoc) => FormDoc) => void; userId: string }) {
  const toast = useToast();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const [selected, setSelected] = useState<Selection>(doc.questions[0]?.id ?? 'welcome');
  const [panel, setPanel] = useState<PanelTab>('question');
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const [sheet, setSheet] = useState<null | 'outline' | 'panel'>(null);

  const question = doc.questions.find((q) => q.id === selected) ?? null;

  const target: PreviewTarget = useMemo(() => (
    selected === 'welcome' ? { kind: 'welcome' } : selected === 'thankyou' ? { kind: 'thankyou' } : { kind: 'question', id: selected }
  ), [selected]);

  // ---------- question operations ----------
  const updateQuestion = (id: string, patch: Partial<Question>) =>
    update((d) => ({ ...d, questions: d.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));

  const add = (type: QuestionType) => {
    const q = newQuestion(type);
    const at = question ? doc.questions.indexOf(question) + 1 : doc.questions.length;
    update((d) => ({ ...d, questions: [...d.questions.slice(0, at), q, ...d.questions.slice(at)] }));
    setSelected(q.id); setPanel('question');
    if (!desktop) setSheet('panel');
  };

  const duplicate = (q: Question) => {
    const copy: Question = { ...JSON.parse(JSON.stringify(q)), id: randomId(8) };
    copy.options = copy.options?.map((o) => ({ ...o, id: randomId(6) }));
    copy.logic = copy.logic?.map((r) => ({ ...r, id: randomId(6) }));
    const at = doc.questions.indexOf(q) + 1;
    update((d) => ({ ...d, questions: [...d.questions.slice(0, at), copy, ...d.questions.slice(at)] }));
    setSelected(copy.id);
    toast.show('Question duplicated');
  };

  const remove = (q: Question) => {
    const before = doc;
    const i = doc.questions.indexOf(q);
    // Removing a question also removes logic rules that jumped to it.
    update((d) => ({
      ...d,
      questions: d.questions.filter((x) => x.id !== q.id).map((x) => (x.logic?.some((r) => r.target === q.id) ? { ...x, logic: x.logic.filter((r) => r.target !== q.id) } : x)),
    }));
    const next = doc.questions[i + 1] ?? doc.questions[i - 1];
    setSelected(next?.id ?? 'welcome');
    toast.show('Question deleted', { action: { label: 'Undo', onClick: () => { update(() => before); setSelected(q.id); } } });
  };

  const changeType = (q: Question, type: QuestionType) => {
    const fresh = newQuestion(type);
    updateQuestion(q.id, {
      type,
      // A Likert grid's options are an answer scale, so they aren't swapped with choice options.
      options: fresh.options && q.options?.length && type !== 'matrix' && q.type !== 'matrix' ? q.options : fresh.options,
      rows: type === 'matrix' ? (q.rows?.length ? q.rows : fresh.rows) : undefined,
      max: fresh.max, min: undefined, minLabel: fresh.minLabel, maxLabel: fresh.maxLabel,
      allowOther: fresh.options ? q.allowOther : undefined, randomize: fresh.options ? q.randomize : undefined,
      logic: [],
    });
  };

  // ---------- panels ----------
  const outline = (
    <Outline doc={doc} selected={selected}
      onSelect={(s) => { setSelected(s); if (panel === 'logic' && (s === 'welcome' || s === 'thankyou')) setPanel('question'); if (!desktop) setSheet(null); }}
      onReorder={(qs) => update((d) => ({ ...d, questions: qs }))} onAdd={add} />
  );

  const panelTabs: { id: PanelTab; label: string }[] = [
    { id: 'question', label: 'Question' }, { id: 'logic', label: 'Logic' }, { id: 'theme', label: 'Theme' }, { id: 'settings', label: 'Settings' },
  ];
  const settingsPanel = (
    <div className="grid gap-6 p-4">
      <div className="fv-segmented" role="tablist" aria-label="Edit">
        {panelTabs.map((t) => (
          <button key={t.id} type="button" role="tab" id={`ptab-${t.id}`} aria-controls="ppanel" aria-selected={panel === t.id} className="fv-tab" style={{ paddingInline: 8 }} onClick={() => setPanel(t.id)}>{t.label}</button>
        ))}
      </div>
      <div id="ppanel" role="tabpanel" aria-labelledby={`ptab-${panel}`}>
        {panel === 'question' && (question
          ? <QuestionEditor key={question.id} q={question} doc={doc} onChange={(p) => updateQuestion(question.id, p)} onChangeType={(t) => changeType(question, t)}
              onDuplicate={() => duplicate(question)} onDelete={() => remove(question)} onOpenLogic={() => setPanel('logic')} />
          : <ScreenEditor which={selected === 'thankyou' ? 'thankyou' : 'welcome'} doc={doc} update={update} />)}
        {panel === 'logic' && (question
          ? <LogicEditor key={question.id} q={question} doc={doc} onChange={(logic) => updateQuestion(question.id, { logic })} />
          : <p className="body m-0 text-ink-muted">Pick a question in the outline to add logic jumps to it.</p>)}
        {panel === 'theme' && <ThemeEditor theme={doc.theme} userId={userId} onChange={(theme) => update((d) => ({ ...d, theme }))} />}
        {panel === 'settings' && <SettingsEditor doc={doc} update={update} />}
      </div>
    </div>
  );

  const preview = (
    <div className="flex h-full flex-col items-center gap-4 overflow-hidden bg-surface-sunken p-4 lg:p-6">
      <div className="flex gap-2" role="group" aria-label="Preview size">
        <button type="button" className="fv-chip fv-chip--filter" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
        <button type="button" className="fv-chip fv-chip--filter" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}>Phone</button>
      </div>
      <div className="min-h-0 w-full flex-1 overflow-hidden rounded-card border border-line"
        style={{ maxWidth: device === 'phone' ? 390 : 760, maxHeight: device === 'phone' ? 760 : undefined }}
        aria-label="Live preview">
        <FormRenderer key={doc.settings.displayMode} doc={doc} mode="preview" embedded target={target} phone={device === 'phone'} />
      </div>
    </div>
  );

  if (desktop) {
    return (
      <div className="grid h-full grid-cols-[340px_1fr_340px]">
        <aside className="overflow-y-auto border-r border-line bg-surface" aria-label="Outline">{outline}</aside>
        <section className="min-w-0">{preview}</section>
        <aside className="overflow-y-auto border-l border-line bg-surface" aria-label="Edit">{settingsPanel}</aside>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <section className="min-h-0 flex-1">{preview}</section>
      <div className="flex flex-none gap-2 border-t border-line bg-surface p-2">
        <button type="button" className="fv-btn fv-btn--secondary flex-1" onClick={() => setSheet('outline')}><ListTree strokeWidth={1.75} aria-hidden />Questions</button>
        <button type="button" className="fv-btn fv-btn--primary flex-1" onClick={() => setSheet('panel')}><SlidersHorizontal strokeWidth={1.75} aria-hidden />Edit</button>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-40 flex items-end bg-overlay" onClick={(e) => { if (e.target === e.currentTarget) setSheet(null); }}
          onKeyDown={(e) => { if (e.key === 'Escape') setSheet(null); }}>
          <div role="dialog" aria-modal="true" aria-label={sheet === 'outline' ? 'Questions' : 'Edit'}
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-sheet bg-surface shadow-float" style={{ animation: 'fv-sheet-in var(--dur-base) var(--ease-out)', borderTopLeftRadius: 'var(--radius-sheet)', borderTopRightRadius: 'var(--radius-sheet)' }}>
            <div className="sticky top-0 z-10 flex justify-end bg-surface p-2">
              <button type="button" className="fv-btn fv-btn--ghost fv-btn--icon" aria-label="Close" onClick={() => setSheet(null)} autoFocus><X strokeWidth={1.75} /></button>
            </div>
            {sheet === 'outline' ? outline : settingsPanel}
          </div>
        </div>
      )}
    </div>
  );
}
