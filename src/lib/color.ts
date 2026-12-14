/** Small colour helpers for form themes (DESIGN.md §8). Only theme data uses hex. */

export function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export const isHex = (v: string) => parseHex(v) !== null;

export function toHex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Mix colour `a` over `b` at `amount` (0..1 of a). */
export function mix(a: string, b: string, amount: number): string {
  const A = parseHex(a), B = parseHex(b);
  if (!A || !B) return a;
  return toHex([0, 1, 2].map((i) => A[i] * amount + B[i] * (1 - amount)) as [number, number, number]);
}

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}
export function luminance(hex: string): number {
  const c = parseHex(hex);
  if (!c) return 0;
  return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
}
export function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Pick the more readable of two colours on a background. */
export function readableOn(bg: string, dark = '#17171C', light = '#FFFFFF'): string {
  return contrast(bg, dark) >= contrast(bg, light) ? dark : light;
}

export const isDarkColour = (hex: string) => luminance(hex) < 0.3;
