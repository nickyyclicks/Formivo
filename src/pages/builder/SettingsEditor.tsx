import type { DisplayMode, FormDoc, FormSettings } from '../../types/form';
import { Field, Switch } from '../../components/ui/Field';

/** Settings panel → Settings (DESIGN.md §7.5). */
export function SettingsEditor({ doc, update }: { doc: FormDoc; update: (fn: (d: FormDoc) => FormDoc) => void }) {
  const s = doc.settings;
  const set = (p: Partial<FormSettings>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }));
  // <input type="datetime-local"> works in local time; we store an ISO string.
  const localValue = s.closeAt ? toLocalInput(s.closeAt) : '';
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <span className="fv-label" id="mode-label">Display</span>
        <div className="fv-segmented" role="radiogroup" aria-labelledby="mode-label">
          {([['one', 'One at a time'], ['classic', 'Classic']] as [DisplayMode, string][]).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={s.displayMode === v} aria-selected={s.displayMode === v} className="fv-tab" onClick={() => set({ displayMode: v })}>{l}</button>
          ))}
        </div>
        <p className="fv-help m-0">{s.displayMode === 'one' ? 'One question per screen. People press Enter to continue.' : 'All questions on one page, with one Submit button.'}</p>
      </div>

      <Switch id="s-progress" checked={s.showProgress} onChange={(v) => set({ showProgress: v })}>Show progress bar</Switch>
      <Switch id="s-once" checked={s.onePerBrowser} onChange={(v) => set({ onePerBrowser: v })}>One response per browser</Switch>
      <div className="grid gap-1">
        <Switch id="s-quiz" checked={!!s.quiz} onChange={(v) => set({ quiz: v })}>Quiz: score the answers</Switch>
        <p className="fv-help m-0">Mark the correct answer on each multiple choice, dropdown or yes/no question. People see their score at the end.</p>
      </div>

      <Field id="s-close" label="Close on a date" help="Leave empty to keep the form open.">
        <input id="s-close" className="fv-input" type="datetime-local" value={localValue} onChange={(e) => set({ closeAt: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
      </Field>
      <Field id="s-max" label="Close after this many responses" help="Leave empty for no limit.">
        <input id="s-max" className="fv-input" inputMode="numeric" value={s.maxResponses ?? ''} onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ''), 10);
          set({ maxResponses: Number.isNaN(n) ? null : n });
        }} />
      </Field>
      <Field id="s-closedmsg" label="Message when the form is closed">
        <textarea id="s-closedmsg" className="fv-textarea" placeholder="This form is closed. Thanks for your interest." value={s.closedMessage} onChange={(e) => set({ closedMessage: e.target.value })} />
      </Field>
      <Field id="s-redirect" label="Web page to open after submitting" help="Optional. People go there 5 seconds after the thank-you screen.">
        <input id="s-redirect" className="fv-input" type="url" placeholder="https://" value={doc.thankYou.redirectUrl} onChange={(e) => update((d) => ({ ...d, thankYou: { ...d.thankYou, redirectUrl: e.target.value } }))} />
      </Field>
      <p className="small m-0 text-ink-muted">Changes reach your live form when you press Publish changes.</p>
    </div>
  );
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
