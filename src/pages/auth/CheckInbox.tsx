import { useEffect, useState } from 'react';
import { Empty } from '../../components/ui/Empty';
import { FieldStack } from '../../components/ui/FieldStack';

/** "Check your inbox" with a Resend button on a 60s cooldown (DESIGN.md §7.3). */
export function CheckInbox({ email, what, onResend, onBack }: { email: string; what: string; onResend: () => Promise<void>; onBack: () => void }) {
  const [wait, setWait] = useState(60);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);
  return (
    <div aria-live="polite">
      <Empty art={<FieldStack pill="stack" colours={['blue', 'violet', 'green']} className="w-40" />} title="Check your inbox"
        action={
          <div className="grid justify-items-center gap-2">
            <button type="button" className={`fv-btn fv-btn--ghost ${busy ? 'fv-btn--loading' : ''}`} disabled={wait > 0}
              onClick={async () => { setBusy(true); try { await onResend(); setWait(60); } finally { setBusy(false); } }}>
              {wait > 0 ? `Resend in ${wait}s` : 'Resend'}
            </button>
            <button type="button" className="fv-btn fv-btn--ghost fv-btn--sm" onClick={onBack}>Use a different email</button>
          </div>
        }>
        We sent {what} to <strong className="text-ink">{email}</strong>. It can take a minute, and sometimes lands in spam.
      </Empty>
    </div>
  );
}
