import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Dropdown menu (DESIGN.md §5): surface-raised, rounded-input, shadow-float, 40px items,
 * danger item last. Arrow keys move between items, Esc closes.
 */
export function Menu({ trigger, children, align = 'right', label }: {
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu' }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    // Focus the first item when the menu opens.
    requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus());
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const onKey = (e: React.KeyboardEvent) => {
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); (box.current?.querySelector('[aria-haspopup]') as HTMLElement)?.focus(); }
    if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="relative" ref={box} onKeyDown={onKey}>
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu' })}
      {open && (
        <div ref={menu} role="menu" aria-label={label} className={`fv-menu top-[calc(100%+6px)] ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, onSelect, danger, href }: { icon?: ReactNode; children: ReactNode; onSelect?: () => void; danger?: boolean; href?: string }) {
  const cls = `fv-menu__item ${danger ? 'fv-menu__item--danger' : ''}`;
  if (href) return <a role="menuitem" tabIndex={-1} className={cls} href={href} onClick={onSelect}>{icon}{children}</a>;
  return <button role="menuitem" tabIndex={-1} type="button" className={cls} onClick={onSelect}>{icon}{children}</button>;
}
