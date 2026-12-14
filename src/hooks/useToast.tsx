import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

/**
 * Toasts (DESIGN.md §5): bottom centre, 4s; errors stay until closed; Undo for 6s on delete.
 * The region is aria-live="polite" so screen readers hear them.
 */
interface ToastAction { label: string; onClick: () => void }
interface Toast { id: number; message: string; error?: boolean; action?: ToastAction; duration?: number }
interface ToastApi {
  show: (message: string, opts?: { action?: ToastAction; duration?: number }) => void;
  error: (message: string, opts?: { action?: ToastAction }) => void;
  dismiss: () => void;
}

const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number>();
  const seq = useRef(0);

  const dismiss = useCallback(() => { window.clearTimeout(timer.current); setToast(null); }, []);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    window.clearTimeout(timer.current);
    const id = ++seq.current;
    setToast({ ...t, id });
    if (!t.error) timer.current = window.setTimeout(() => setToast((c) => (c?.id === id ? null : c)), t.duration ?? (t.action ? 6000 : 4000));
  }, []);

  const api: ToastApi = {
    show: (message, opts) => push({ message, ...opts }),
    error: (message, opts) => push({ message, error: true, ...opts }),
    dismiss,
  };

  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4">
        {toast && (
          <div key={toast.id} className={`fv-toast pointer-events-auto ${toast.error ? 'fv-toast--error' : ''}`} style={{ animation: 'fv-sheet-in var(--dur-base) var(--ease-out)' }}>
            <span className="fv-toast__dot" aria-hidden />
            <span className="py-1">{toast.message}</span>
            {toast.action && (
              <button type="button" onClick={() => { toast.action!.onClick(); dismiss(); }}>{toast.action.label}</button>
            )}
            {toast.error && !toast.action && <button type="button" onClick={dismiss}>Close</button>}
            {!toast.action && !toast.error && <span className="w-2" />}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useToast must be used inside ToastProvider');
  return v;
}
