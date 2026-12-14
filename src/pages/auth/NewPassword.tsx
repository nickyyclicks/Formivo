import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';
import { Field } from '../../components/ui/Field';
import { friendlyError, supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Skel } from '../../components/ui/Skeleton';

/** /reset/new: opened from the reset email. Choose a new password. */
export default function NewPassword() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (password.length < 8) { setError('Use at least 8 characters.'); return; }
    setBusy(true); setError(null);
    try {
      const { error: e } = await supabase.auth.updateUser({ password });
      if (e) throw e;
      toast.show('Password changed');
      window.location.replace('/forms');
    } catch (e) { setError(friendlyError(e)); } finally { setBusy(false); }
  };

  if (loading) return <AuthLayout><Skel style={{ height: 200 }} /></AuthLayout>;
  if (!user) {
    return (
      <AuthLayout>
        <h1 className="display-m m-0">This link has expired</h1>
        <p className="body-l m-0 mt-2 text-ink-muted">Reset links work once and for one hour. Ask for a new one.</p>
        <button type="button" className="fv-btn fv-btn--primary mt-8" onClick={() => nav('/reset')}>Get a new link</button>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout>
      <h1 className="display-m m-0">Choose a new password</h1>
      <p className="body-l m-0 mt-2 text-ink-muted">For {user.email}</p>
      <form noValidate onSubmit={submit} className="mt-8 grid gap-5">
        <Field id="password" label="New password" error={error} help="At least 8 characters.">
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!error} describedBy={error ? 'password-err' : 'password-help'} />
        </Field>
        <button type="submit" className={`fv-btn fv-btn--primary w-full ${busy ? 'fv-btn--loading' : ''}`}>Save password</button>
      </form>
      <p className="small mt-8 text-ink-muted"><Link className="link" to="/forms">Skip for now</Link></p>
    </AuthLayout>
  );
}
