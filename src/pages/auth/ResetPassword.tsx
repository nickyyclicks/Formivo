import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { CheckInbox } from './CheckInbox';
import { Field } from '../../components/ui/Field';
import { friendlyError, siteUrl, supabase } from '../../lib/supabase';

/** /reset: ask for a password-reset email. */
export default function ResetPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${siteUrl()}/reset/new` });
    if (e) throw e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setError('Type your email address, like name@example.nl.'); return; }
    setBusy(true); setError(null);
    try { await send(); setSent(true); } catch (e) { setError(friendlyError(e)); } finally { setBusy(false); }
  };

  if (sent) return <AuthLayout><CheckInbox email={email.trim()} what="a link to choose a new password" onResend={send} onBack={() => setSent(false)} /></AuthLayout>;

  return (
    <AuthLayout>
      <h1 className="display-m m-0">Reset your password</h1>
      <p className="body-l m-0 mt-2 text-ink-muted">We'll email you a link to choose a new one.</p>
      <form noValidate onSubmit={submit} className="mt-8 grid gap-5">
        <Field id="email" label="Email" error={error}>
          <input id="email" className="fv-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!error || undefined} aria-describedby={error ? 'email-err' : undefined} />
        </Field>
        <button type="submit" className={`fv-btn fv-btn--primary w-full ${busy ? 'fv-btn--loading' : ''}`}>Email me a link</button>
      </form>
      <p className="small mt-8 text-ink-muted"><Link className="link" to="/login">Back to log in</Link></p>
    </AuthLayout>
  );
}
