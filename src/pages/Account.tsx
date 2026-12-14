import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Field } from '../components/ui/Field';
import { ConfirmDialog } from '../components/ui/Dialog';
import { PasswordInput } from './auth/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { applyThemePref, getThemePref, type ThemePref } from '../hooks/useThemePref';
import { friendlyError, siteUrl, supabase } from '../lib/supabase';
import { deleteMyAccount } from '../lib/formsApi';

/** Account (DESIGN.md §7.9): a card stack, max 640px: email, password, theme, delete account. */
export default function Account() {
  const { user, updateProfile, signOut } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [email, setEmail] = useState(user?.email ?? '');
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const [theme, setTheme] = useState<ThemePref>(getThemePref());
  const [confirm, setConfirm] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState<string | null>(null);

  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setEmailErr('Type an email address, like name@example.nl.'); return; }
    if (email.trim() === user?.email) { setEmailErr('This is already your email address.'); return; }
    setEmailBusy(true); setEmailErr(null);
    try {
      const { error } = await supabase.auth.updateUser({ email: email.trim() }, { emailRedirectTo: `${siteUrl()}/account` });
      if (error) throw error;
      toast.show('Check both inboxes to confirm the change');
    } catch (x) { setEmailErr(friendlyError(x)); } finally { setEmailBusy(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setPwErr('Use at least 8 characters.'); return; }
    setPwBusy(true); setPwErr(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword(''); toast.show('Password changed');
    } catch (x) { setPwErr(friendlyError(x)); } finally { setPwBusy(false); }
  };

  const pickTheme = (t: ThemePref) => {
    setTheme(t); applyThemePref(t);
    updateProfile({ theme: t }).catch(() => undefined);
  };

  const deleteAccount = async () => {
    setDelBusy(true); setDelErr(null);
    try {
      await deleteMyAccount(user!.id);
      await signOut();
      nav('/');
      toast.show('Account deleted');
    } catch (x) { setDelErr(friendlyError(x)); setConfirm(false); } finally { setDelBusy(false); }
  };

  return (
    <AppShell>
      <main className="mx-auto grid max-w-[640px] gap-5 px-4 py-8">
        <h1 className="display-m m-0">Account</h1>

        <form className="fv-card grid gap-4" onSubmit={saveEmail} noValidate aria-labelledby="acc-email">
          <h2 id="acc-email" className="title m-0">Email</h2>
          <Field id="email" label="Email address" error={emailErr} help="We send a link to confirm a new address.">
            <input id="email" className="fv-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!emailErr || undefined} aria-describedby={emailErr ? 'email-err' : 'email-help'} />
          </Field>
          <button type="submit" className={`fv-btn fv-btn--secondary justify-self-start ${emailBusy ? 'fv-btn--loading' : ''}`}>Change email</button>
        </form>

        <form className="fv-card grid gap-4" onSubmit={savePassword} noValidate aria-labelledby="acc-pw">
          <h2 id="acc-pw" className="title m-0">Password</h2>
          <Field id="new-password" label="New password" error={pwErr} help="At least 8 characters.">
            <PasswordInput id="new-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!pwErr} describedBy={pwErr ? 'new-password-err' : 'new-password-help'} />
          </Field>
          <button type="submit" className={`fv-btn fv-btn--secondary justify-self-start ${pwBusy ? 'fv-btn--loading' : ''}`}>Change password</button>
        </form>

        <section className="fv-card grid gap-4" aria-labelledby="acc-theme">
          <h2 id="acc-theme" className="title m-0">Theme</h2>
          <div className="fv-segmented max-w-[360px]" role="radiogroup" aria-labelledby="acc-theme">
            {(['system', 'light', 'dark'] as ThemePref[]).map((t) => (
              <button key={t} type="button" role="radio" aria-checked={theme === t} aria-selected={theme === t} className="fv-tab" onClick={() => pickTheme(t)}>
                {t === 'system' ? 'System' : t === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
          <p className="fv-help m-0">System follows your device setting. Your forms keep their own theme.</p>
        </section>

        <section className="fv-card grid gap-4" aria-labelledby="acc-delete">
          <h2 id="acc-delete" className="title m-0">Delete account</h2>
          <p className="body m-0 text-ink-muted">This deletes your account, all your forms, all responses and uploaded files.</p>
          {delErr && <p className="fv-error m-0" role="alert"><AlertCircle strokeWidth={1.75} aria-hidden />{delErr}</p>}
          <button type="button" className="fv-btn fv-btn--secondary justify-self-start text-danger-deep" onClick={() => setConfirm(true)}>Delete account</button>
        </section>
      </main>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={deleteAccount} busy={delBusy} confirmLabel="Delete account"
        title="Delete your account?" body="All your forms, responses and files go with it. This can't be undone." />
    </AppShell>
  );
}
