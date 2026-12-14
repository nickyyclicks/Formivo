import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { FormTheme } from '../../types/form';
import { ACCENT_SWATCHES, THEME_FONTS, THEME_PRESETS, accentIsWeak, loadAllFonts, themeFromPreset, withAutoText } from '../../lib/themes';
import { isHex, readableOn } from '../../lib/color';
import { MAX_FILE_BYTES, uploadFormImage } from '../../lib/formsApi';
import { fmtBytes } from '../../lib/format';
import { useToast } from '../../hooks/useToast';
import { Field, Switch } from '../../components/ui/Field';

/**
 * Settings panel → Theme (DESIGN.md §8), top to bottom: preset grid, background (swatch + hex, or image
 * with "Darken image"), accent (six brand colours + custom), font (each option in its own font), Light/Dark.
 */
export function ThemeEditor({ theme, userId, onChange }: { theme: FormTheme; userId: string; onChange: (t: FormTheme) => void }) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => { loadAllFonts(); }, []);

  // Any change after picking a preset turns the theme into "Custom".
  const set = (p: Partial<FormTheme>, autoText = false) => {
    let next: FormTheme = { ...theme, ...p, preset: 'custom' };
    if (autoText) next = withAutoText(next);
    if (p.accent) next.onAccent = readableOn(p.accent);
    onChange(next);
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) { toast.error('Choose an image file, like a JPG or PNG.'); return; }
    if (f.size > MAX_FILE_BYTES) { toast.error(`This image is ${fmtBytes(f.size)}. Choose one of 5 MB or less.`); return; }
    setUploading(true);
    try { set({ backgroundImage: await uploadFormImage(userId, f) }); toast.show('Image added'); }
    catch { toast.error("Couldn't upload the image. Try again."); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const presetName = THEME_PRESETS.find((p) => p.id === theme.preset)?.name ?? 'Custom';

  return (
    <div className="grid gap-6">
      {/* 1. Presets */}
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <span className="fv-label" id="preset-label">Theme</span>
          <span className="small text-ink-muted">{presetName}</span>
        </div>
        <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-labelledby="preset-label">
          {THEME_PRESETS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={theme.preset === p.id} className="fv-preset"
              onClick={() => onChange({ ...themeFromPreset(p.id), backgroundImage: theme.backgroundImage, overlay: theme.overlay })}>
              <span className="fv-preset__face" style={{ background: p.theme.background, color: p.theme.text, fontFamily: `"${p.theme.font}", system-ui` }}>
                <span className="fv-preset__q">Aa</span>
                <span className="fv-preset__btn" style={{ background: p.theme.accent, color: p.theme.onAccent }}>OK</span>
              </span>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Background */}
      <div className="grid gap-2">
        <span className="fv-label">Background</span>
        <ColourInput id="bg" label="Background colour" value={theme.background} onChange={(v) => set({ background: v }, true)} />
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Upload a background image" onChange={(e) => upload(e.target.files?.[0])} />
        {theme.backgroundImage ? (
          <div className="grid gap-3">
            <div className="relative h-24 overflow-hidden rounded-input border border-line" style={{ backgroundImage: `url("${theme.backgroundImage}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
              <button type="button" className="fv-btn fv-btn--secondary fv-btn--sm fv-btn--icon absolute right-2 top-2" aria-label="Remove image" onClick={() => set({ backgroundImage: '' })}><X strokeWidth={1.75} /></button>
            </div>
            <label className="grid gap-1" htmlFor="darken">
              <span className="fv-label flex justify-between"><span>Darken image</span><span className="text-ink-muted">{theme.overlay}%</span></span>
              <input id="darken" className="fv-range" type="range" min={0} max={70} step={5} value={theme.overlay} onChange={(e) => set({ overlay: Number(e.target.value) })} />
            </label>
          </div>
        ) : (
          <button type="button" className={`fv-btn fv-btn--secondary ${uploading ? 'fv-btn--loading' : ''}`} onClick={() => fileRef.current?.click()}>
            <ImagePlus strokeWidth={1.75} aria-hidden />Upload image
          </button>
        )}
        <p className="fv-help m-0">Images up to 5 MB.</p>
      </div>

      {/* 3. Accent */}
      <div className="grid gap-2">
        <span className="fv-label" id="accent-label">Accent</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="accent-label">
          {ACCENT_SWATCHES.map((s) => (
            <button key={s.hex} type="button" role="radio" aria-checked={theme.accent.toUpperCase() === s.hex} aria-label={s.name}
              className="h-9 w-9 cursor-pointer rounded-pill border-2 p-0"
              style={{ background: s.hex, borderColor: theme.accent.toUpperCase() === s.hex ? 'var(--ink)' : 'transparent', boxShadow: 'inset 0 0 0 2px var(--surface)' }}
              onClick={() => set({ accent: s.hex })} />
          ))}
        </div>
        <ColourInput id="accent" label="Custom accent" value={theme.accent} onChange={(v) => set({ accent: v })} />
        {accentIsWeak(theme) && <span className="fv-chip fv-chip--sun justify-self-start" role="status">Hard to see. Try a darker accent.</span>}
      </div>

      {/* 4. Font */}
      <Field id="font" label="Font">
        <select id="font" className="fv-select" value={theme.font} style={{ fontFamily: `"${theme.font}", system-ui` }} onChange={(e) => set({ font: e.target.value })}>
          {THEME_FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: `"${f}", system-ui` }}>{f}</option>)}
        </select>
      </Field>

      {/* 5. Light / dark */}
      <Switch id="dark" checked={theme.mode === 'dark'} onChange={(v) => set({ mode: v ? 'dark' : 'light' })}>Dark</Switch>

      {/* Text colour: automatic unless the creator sets it */}
      <div className="grid gap-2">
        <Switch id="autotext" checked={!theme.customText} onChange={(v) => {
          const next = { ...theme, preset: 'custom', customText: !v };
          onChange(v ? withAutoText(next) : next);
        }}>Pick text colour automatically</Switch>
        {theme.customText && <ColourInput id="text" label="Text colour" value={theme.text} onChange={(v) => onChange({ ...theme, preset: 'custom', text: v, customText: true })} />}
      </div>
    </div>
  );
}

/** Swatch + hex input. Keeps the typed text until it is a valid colour. */
function ColourInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="flex items-center gap-2">
      <input type="color" aria-label={`${label}: pick`} value={isHex(value) && value.length === 7 ? value : '#FFFFFF'}
        className="h-11 w-11 flex-none cursor-pointer rounded-input border border-line-strong bg-surface p-1"
        onChange={(e) => onChange(e.target.value.toUpperCase())} />
      <input id={id} aria-label={`${label}: hex code`} className="fv-input" value={text} maxLength={7} spellCheck={false}
        aria-invalid={!isHex(text) || undefined}
        onChange={(e) => { const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`; setText(v); if (isHex(v) && v.length === 7) onChange(v.toUpperCase()); }} />
    </div>
  );
}
