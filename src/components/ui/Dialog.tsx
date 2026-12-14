import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Dialog (DESIGN.md §5): surface, rounded-sheet, shadow-float, overlay scrim, max 480px,
 * title in `title`, actions right-aligned. Built on native <dialog> for focus trapping and Esc.
 */
export function Dialog({ open, onClose, title, children, actions, wide, labelledBy }: {
  open: boolean; onClose: () => void; title?: ReactNode; children?: ReactNode; actions?: ReactNode; wide?: boolean; labelledBy?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const id = labelledBy ?? 'dlg-title';
  return (
    <dialog
      ref={ref}
      className="fv-dialog"
      aria-labelledby={title ? id : undefined}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open && (
        <div className={`w-full ${wide ? 'max-w-[720px]' : 'max-w-[480px]'} rounded-sheet bg-surface p-6 shadow-float`} style={{ width: wide ? 720 : 480, maxWidth: '100%' }}>
          {title && <h2 id={id} className="title m-0 mb-3">{title}</h2>}
          {children}
          {actions && <div className="mt-6 flex flex-wrap justify-end gap-2">{actions}</div>}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel, busy }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: ReactNode; confirmLabel: string; busy?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}
      actions={<>
        <button type="button" className="fv-btn fv-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className={`fv-btn fv-btn--danger ${busy ? 'fv-btn--loading' : ''}`} onClick={onConfirm}>{confirmLabel}</button>
      </>}>
      <p className="m-0 text-body text-ink-muted">{body}</p>
    </Dialog>
  );
}
