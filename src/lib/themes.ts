import type { CSSProperties } from 'react';
import type { FormTheme } from '../types/form';
import { contrast, mix, readableOn, isDarkColour } from './color';

/** DESIGN.md §8: the nine preset themes. */
export interface ThemePreset { id: string; name: string; theme: Omit<FormTheme, 'preset' | 'backgroundImage' | 'overlay'> }

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'formivo', name: 'Formivo', theme: { mode: 'light', background: '#F3F4F7', text: '#17171C', muted: '#5B606D', accent: '#2E5BFF', onAccent: '#FFFFFF', font: 'Onest' } },
  { id: 'midnight', name: 'Midnight', theme: { mode: 'dark', background: '#0F1014', text: '#F2F3F6', muted: '#A3A8B5', accent: '#A387FF', onAccent: '#17171C', font: 'Onest' } },
  { id: 'ocean', name: 'Ocean', theme: { mode: 'dark', background: '#1A3AC2', text: '#FFFFFF', muted: '#E3EAFF', accent: '#FFC21A', onAccent: '#17171C', font: 'Space Grotesk' } },
  { id: 'sunbeam', name: 'Sunbeam', theme: { mode: 'light', background: '#FFF4D1', text: '#2B2100', muted: '#6E4E00', accent: '#17171C', onAccent: '#FFFFFF', font: 'Bricolage Grotesque' } },
  { id: 'mint', name: 'Mint', theme: { mode: 'light', background: '#DDF6E9', text: '#0B3B27', muted: '#2F5E49', accent: '#086B45', onAccent: '#FFFFFF', font: 'Nunito' } },
  { id: 'bubblegum', name: 'Bubblegum', theme: { mode: 'light', background: '#FFE3F0', text: '#4A0F2C', muted: '#7D2F55', accent: '#A8175A', onAccent: '#FFFFFF', font: 'Plus Jakarta Sans' } },
  { id: 'coral', name: 'Coral', theme: { mode: 'light', background: '#FF5B3A', text: '#17171C', muted: '#3A1A10', accent: '#17171C', onAccent: '#FFFFFF', font: 'Bricolage Grotesque' } },
  { id: 'lilac-night', name: 'Lilac night', theme: { mode: 'dark', background: '#2A1F55', text: '#F4F0FF', muted: '#C9BEF0', accent: '#FFC21A', onAccent: '#17171C', font: 'Plus Jakarta Sans' } },
  { id: 'paper', name: 'Paper', theme: { mode: 'light', background: '#FFFFFF', text: '#1E1E22', muted: '#5B606D', accent: '#17171C', onAccent: '#FFFFFF', font: 'Fraunces' } },
];

/** DESIGN.md §8 font list. */
export const THEME_FONTS = ['Onest', 'Bricolage Grotesque', 'Space Grotesk', 'Nunito', 'Plus Jakarta Sans', 'Fraunces', 'Lora', 'IBM Plex Mono'];

/** The six brand colours offered as accents (light values from tokens.css). */
export const ACCENT_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Blue', hex: '#2E5BFF' },
  { name: 'Violet', hex: '#7B4DFF' },
  { name: 'Sun', hex: '#FFC21A' },
  { name: 'Green', hex: '#10B86A' },
  { name: 'Coral', hex: '#FF5B3A' },
  { name: 'Pink', hex: '#FF4D9E' },
];

export function themeFromPreset(id: string): FormTheme {
  const p = THEME_PRESETS.find((x) => x.id === id) ?? THEME_PRESETS[0];
  return { preset: p.id, backgroundImage: '', overlay: 30, ...p.theme };
}

export const defaultTheme = (): FormTheme => themeFromPreset('formivo');

/** Text colour picked automatically for contrast, unless the creator set it (DESIGN.md §8). */
export function withAutoText(t: FormTheme): FormTheme {
  if (t.customText) return t;
  const text = readableOn(t.background, '#17171C', '#FFFFFF');
  return { ...t, text, muted: mix(text, t.background, 0.72) };
}

export const accentIsWeak = (t: FormTheme) => contrast(t.accent, t.background) < 3;

/** Does the theme look dark or saturated (for the Made with Formivo variant, §10)? */
export const themeIsDarkish = (t: FormTheme) => t.mode === 'dark' || isDarkColour(t.background) || !!t.backgroundImage;

/** Map a form theme to the CSS variables of the public form root (DESIGN.md §8). */
export function themeVars(t: FormTheme): CSSProperties {
  const surface = t.mode === 'dark' ? mix('#000000', t.background, 0.2) : mix('#FFFFFF', t.background, 0.4);
  const vars: Record<string, string> = {
    '--canvas': t.background,
    '--ink': t.text,
    '--ink-muted': t.muted,
    '--blue': t.accent,
    '--blue-deep': t.accent,
    '--on-blue': t.onAccent,
    '--opt': t.accent,
    '--opt-tint': mix(t.accent, t.background, 0.15),
    '--opt-ink': t.text,
    '--surface': surface,
    '--surface-sunken': mix(t.text, t.background, 0.1),
    '--line': mix(t.text, t.background, 0.18),
    '--line-strong': mix(t.text, t.background, 0.55),
    '--focus': t.accent,
    '--font-sans': `"${t.font}", system-ui, sans-serif`,
    '--font-display': `"${t.font}", system-ui, sans-serif`,
    fontFamily: `"${t.font}", system-ui, sans-serif`,
    colorScheme: t.mode,
  };
  return vars as CSSProperties;
}

/** Background layer for the public form root, with the "Darken image" overlay. */
export function themeBackground(t: FormTheme): CSSProperties {
  if (!t.backgroundImage) return { background: t.background };
  const a = Math.max(0, Math.min(70, t.overlay)) / 100;
  return {
    backgroundColor: t.background,
    backgroundImage: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url("${t.backgroundImage}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed',
  };
}

const loaded = new Set<string>(['Onest', 'Bricolage Grotesque']);
/** Load only the chosen font, on demand (DESIGN.md §8). */
export function loadFont(font: string) {
  if (loaded.has(font) || !THEME_FONTS.includes(font)) return;
  loaded.add(font);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font).replace(/%20/g, '+')}:wght@400;500;600;700&display=swap`;
  document.head.appendChild(link);
}

/** For the font dropdown in the theme editor: each option is shown in its own font. */
export function loadAllFonts() { THEME_FONTS.forEach(loadFont); }
