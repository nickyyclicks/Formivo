import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AuthLayout } from './AuthLayout';
import { CheckInbox } from './CheckInbox';
import { PasswordInput } from './PasswordInput';
import { Field } from '../../components/ui/Field';
import { SetupNotice } from '../../components/SetupNotice';
import { friendlyError, siteUrl, supabase, supabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';

/**
 * Sign up and log in share one form (DESIGN.md §7.3): email, password with a show toggle,
 * and a text link that switches to the magic-link mode.
 */
export function AuthForm({ kind }: { kind: 'signup' | 'login' }) {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [mode, setMode] = useState<'password' | 'magic'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({});
  const [sent, setSent] = useState<null | 'magic' | 'confirm'>(null);

  const template = params.get('template');
  const next = params.get('next') || (template ? `/forms?template=${template}` : '/forms');
  const redirectTo = `${siteUrl()}${next.startsWith('/') ? next : '/forms'}`;

  if (!supabaseConfigured) return <SetupNotice />;
  if (!loading && user) return <Navigate to={next} replace />;

  const validate = () => {
    const fe: typeof fieldErr = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) fe.email = email.includes('@') ? 'Add the part after the dot, like .nl.' : 'Type your email address, like name@example.nl.';
    if (mode === 'password' && password.length < 8) fe.password = kind === 'signup' ? 'Use at least 8 characters.' : 'Type your password (at least 8 characters).';
    setFieldErr(fe);
    return !fe.email && !fe.password;
  };

  const sendMagic = async () => {
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo, shouldCreateUser: true } });
    if (e) throw e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'magic') { await sendMagic(); setSent('magic'); return; }
      if (kind === 'signup') {
        const { data, error: e } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo } });
        if (e) throw e;
        // Supabase returns a user without identities when the email is already registered.
        if (data.user && data.user.identities?.length === 0) throw new Error('already registered');
        if (!data.session) { setSent('confirm'); return; }
        nav(next, { replace: true });
      } else {
        const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (e) throw e;
        nav(next, { replace: true });
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <AuthLayout>
        <CheckInbox email={email.trim()} what={sent === 'magic' ? 'a sign-in link' : 'a link to confirm your account'}
          onResend={async () => {
            if (sent === 'magic') await sendMagic();
            else await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: redirectTo } });
          }}
          onBack={() => setSent(null)} />
      </AuthLayout>
    );
  }

  const isSignup = kind === 'signup';
  const qs = params.toString() ? `?${params.toString()}` : '';
  return (
    <AuthLayout>
      <h1 className="display-m m-0">{isSignup ? 'Make your free account' : 'Welcome back'}</h1>
      <p className="body-l m-0 mt-2 text-ink-muted">
        {isSignup ? 'Unlimited forms and responses. No card needed.' : 'Log in to see your forms and answers.'}
      </p>
      <form noValidate onSubmit={submit} className="mt-8 grid gap-5">
        <Field id="email" label="Email" error={fieldErr.email}>
          <input id="email" className="fv-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!fieldErr.email || undefined} aria-describedby={fieldErr.email ? 'email-err' : undefined} />
        </Field>
        {mode === 'password' && (
          <Field id="password" label="Password" error={fieldErr.password} help={isSignup ? 'At least 8 characters.' : undefined}>
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete={isSignup ? 'new-password' : 'current-password'}
              invalid={!!fieldErr.password} describedBy={fieldErr.password ? 'password-err' : isSignup ? 'password-help' : undefined} />
          </Field>
        )}
        {error && <p className="fv-error m-0" role="alert"><AlertCircle strokeWidth={1.75} aria-hidden />{error}</p>}
        <button type="submit" className={`fv-btn fv-btn--primary w-full ${busy ? 'fv-btn--loading' : ''}`}>
          {mode === 'magic' ? 'Email me a link' : isSignup ? 'Create account' : 'Log in'}
        </button>
        <div className="flex flex-wrap justify-between gap-3 text-small">
          <button type="button" className="link cursor-pointer border-0 bg-transparent p-0 text-small" onClick={() => { setMode(mode === 'password' ? 'magic' : 'password'); setError(null); setFieldErr({}); }}>
            {mode === 'password' ? 'Email me a sign-in link instead' : 'Use a password instead'}
          </button>
          {!isSignup && mode === 'password' && <Link to="/reset" className="link">Forgot your password?</Link>}
        </div>
      </form>
      <p className="small mt-8 text-ink-muted">
        {isSignup ? <>Already have an account? <Link className="link" to={`/login${qs}`}>Log in</Link></> : <>New to Formivo? <Link className="link" to={`/signup${qs}`}>Sign up free</Link></>}
      </p>
      {isSignup && <p className="caption mt-2 text-ink-muted">By signing up you agree to the <Link className="link" to="/terms">terms</Link> and <Link className="link" to="/privacy">privacy policy</Link>.</p>}
    </AuthLayout>
  );
}
