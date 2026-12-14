import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({ id, value, onChange, autoComplete, invalid, describedBy }: {
  id: string; value: string; onChange: (v: string) => void; autoComplete: string; invalid?: boolean; describedBy?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} className="fv-input pr-14" type={show ? 'text' : 'password'} value={value} autoComplete={autoComplete}
        aria-invalid={invalid || undefined} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm fv-btn--icon absolute right-1 top-1/2 -translate-y-1/2"
        aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((s) => !s)}>
        {show ? <EyeOff strokeWidth={1.75} /> : <Eye strokeWidth={1.75} />}
      </button>
    </div>
  );
}
