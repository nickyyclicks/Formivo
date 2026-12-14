const COLOURS = ['blue', 'violet', 'coral', 'sun', 'green', 'pink'] as const;

/** Initials on a brand colour chosen from the user id (DESIGN.md §5). */
export function Avatar({ id, email, small }: { id: string; email: string; small?: boolean }) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const c = COLOURS[h % COLOURS.length];
  const name = email.split('@')[0].replace(/[^a-zA-Z]+/g, ' ').trim();
  const parts = name.split(' ').filter(Boolean);
  const initials = ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase();
  return (
    <span className={`fv-avatar ${small ? 'fv-avatar--sm' : ''}`} style={{ background: `var(--${c})`, color: `var(--on-${c})` }} aria-hidden>
      {initials}
    </span>
  );
}
