import { useState } from 'react';
import { Dialog } from '../../components/ui/Dialog';
import { FieldStack, coloursOf } from '../../components/ui/FieldStack';
import { publicFormUrl } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import type { FormDoc } from '../../types/form';
import ripple from '../../assets/patterns/pattern-ripple.svg';

/** Publish success (DESIGN.md §7.5): the field stack drops in pill by pill, "Your form is live", the link, Copy link, Open Share. */
export function PublishDialog({ open, slug, doc, onClose, onShare }: { open: boolean; slug: string; doc: FormDoc | null; onClose: () => void; onShare: () => void }) {
  const toast = useToast();
  const url = publicFormUrl(slug);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); toast.show('Link copied'); } catch { toast.error("Couldn't copy. Select the link and copy it yourself."); }
  };
  return (
    <Dialog open={open} onClose={onClose}
      actions={<>
        <button type="button" className="fv-btn fv-btn--ghost" onClick={onClose}>Close</button>
        <button type="button" className="fv-btn fv-btn--primary" onClick={onShare}>Open Share</button>
      </>}>
      <div className="-mx-6 -mt-6 mb-6 grid h-40 place-items-center overflow-hidden rounded-t-sheet" style={{ backgroundImage: `url("${ripple}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="w-48 rounded-card bg-surface p-4">
          <FieldStack pill="stack" drop colours={coloursOf(doc?.questions ?? [])} />
        </div>
      </div>
      <h2 className="title m-0">Your form is live</h2>
      <p className="body m-0 mt-1 text-ink-muted">Anyone with the link can fill it in now.</p>
      <div className="mt-4 flex gap-2">
        <input className="fv-input" readOnly value={url} aria-label="Form link" onFocus={(e) => e.target.select()} />
        <button type="button" className="fv-btn fv-btn--accent flex-none" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      </div>
    </Dialog>
  );
}
