/** Dates as "3 Dec", relative times as "Edited 2 hours ago", numbers as 1,204 (DESIGN.md §11). */
const nf = new Intl.NumberFormat('en-GB');
export const fmtNumber = (n: number) => nf.format(n);

export function fmtDate(iso: string | Date, withYear?: boolean): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const showYear = withYear ?? d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(showYear ? { year: 'numeric' } : {}) });
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return `${fmtDate(d)}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  const min = Math.floor(diff / 60);
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return h === 1 ? '1 hour ago' : `${h} hours ago`;
  const days = Math.floor(h / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return `on ${fmtDate(iso)}`;
}

/** "Edited 2 hours ago" / "Edited 4 Dec" */
export function editedLabel(iso: string): string {
  const t = timeAgo(iso);
  return t.startsWith('on ') ? `Edited ${t.slice(3)}` : `Edited ${t}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${fmtNumber(n)} ${n === 1 ? one : many}`;

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
