import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';

/** Label + control + help/error (DESIGN.md §5). Pass the control as children with the given id. */
export function Field({ id, label, required, help, error, children }: { id: string; label: ReactNode; required?: boolean; help?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <div className="fv-field">
      <label className="fv-label" htmlFor={id}>{label}{required && <span className="fv-req" aria-hidden>*</span>}</label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="fv-error m-0"><AlertCircle strokeWidth={1.75} aria-hidden />{error}</p>
      ) : help ? (
        <p id={`${id}-help`} className="fv-help m-0">{help}</p>
      ) : null}
    </div>
  );
}

export function Switch({ checked, onChange, children, id }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; id?: string }) {
  return (
    <label className="fv-switch" htmlFor={id}>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}
