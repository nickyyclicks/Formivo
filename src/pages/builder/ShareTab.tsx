import { useEffect, useRef, useState } from 'react';
import { Code, Download, Link2, QrCode, Share2 } from 'lucide-react';
import QRCode from 'qrcode';
import type { FormDoc, FormRow } from '../../types/form';
import { publicFormUrl } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import { Empty } from '../../components/ui/Empty';
import { FieldStack, coloursOf } from '../../components/ui/FieldStack';
import { Field } from '../../components/ui/Field';
import { downloadFile, safeFileName } from '../../lib/csv';

/** Share tab (DESIGN.md §7.6): Link, QR code and Embed cards, then the social preview note. */
export function ShareTab({ row, doc, onPublish, publishing }: { row: FormRow; doc: FormDoc; onPublish: () => void; publishing: boolean }) {
  const toast = useToast();
  const url = publicFormUrl(row.slug);
  const [w, setW] = useState('100%');
  const [h, setH] = useState('600');

  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); toast.show(done); } catch { toast.error("Couldn't copy. Select the text and copy it yourself."); }
  };

  if (!row.published_doc || row.status === 'draft') {
    return (
      <div className="h-full overflow-y-auto">
        <main className="mx-auto max-w-[640px] px-4 py-12">
          <div className="fv-card">
            <Empty art={<FieldStack pill="stack" colours={coloursOf(doc.questions)} className="w-40" />} title="Publish your form to share it"
              action={<button type="button" className={`fv-btn fv-btn--accent ${publishing ? 'fv-btn--loading' : ''}`} onClick={onPublish}>Publish</button>}>
              Once it's live you get a link, a QR code and an embed code here.
            </Empty>
          </div>
        </main>
      </div>
    );
  }

  const size = (v: string) => (/^\d+$/.test(v.trim()) ? `${v.trim()}px` : v.trim() || '100%');
  const embed = `<iframe src="${url}" title="${(row.title || 'Form').replace(/"/g, '&quot;')}" style="width:${size(w)};height:${size(h)};border:0;border-radius:20px" allow="clipboard-write" loading="lazy"></iframe>`;
  const t = (row.published_doc ?? doc).theme;

  return (
    <div className="h-full overflow-y-auto">
      <main className="mx-auto grid max-w-app gap-5 px-4 py-8 md:px-8">
        {row.status === 'closed' && <p className="fv-chip fv-chip--sun m-0 justify-self-start">This form is closed. People see your closed message instead of the questions.</p>}
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="fv-card grid content-start gap-4" aria-labelledby="share-link">
            <h2 id="share-link" className="title m-0 flex items-center gap-2"><Link2 strokeWidth={1.75} aria-hidden />Link</h2>
            <p className="body m-0 text-ink-muted">Send it by email, chat or social media.</p>
            <input className="fv-input" readOnly value={url} aria-label="Form link" onFocus={(e) => e.target.select()} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="fv-btn fv-btn--primary" onClick={() => copy(url, 'Link copied')}>Copy link</button>
              <a className="fv-btn fv-btn--secondary" href={url} target="_blank" rel="noopener">Open</a>
              {'share' in navigator && (
                <button type="button" className="fv-btn fv-btn--ghost fv-btn--icon" aria-label="Share" onClick={() => navigator.share({ title: row.title, url }).catch(() => undefined)}><Share2 strokeWidth={1.75} /></button>
              )}
            </div>
          </section>

          <QrCard url={url} title={row.title} />

          <section className="fv-card grid content-start gap-4" aria-labelledby="share-embed">
            <h2 id="share-embed" className="title m-0 flex items-center gap-2"><Code strokeWidth={1.75} aria-hidden />Embed</h2>
            <p className="body m-0 text-ink-muted">Paste this code into your website.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field id="emb-w" label="Width"><input id="emb-w" className="fv-input" value={w} onChange={(e) => setW(e.target.value)} /></Field>
              <Field id="emb-h" label="Height"><input id="emb-h" className="fv-input" value={h} onChange={(e) => setH(e.target.value)} /></Field>
            </div>
            <pre className="fv-code" aria-label="Embed code">{embed}</pre>
            <button type="button" className="fv-btn fv-btn--secondary justify-self-start" onClick={() => copy(embed, 'Code copied')}>Copy code</button>
          </section>
        </div>

        <section className="fv-card grid gap-4 md:grid-cols-[minmax(0,420px)_1fr] md:items-center" aria-labelledby="share-og">
          <div className="overflow-hidden rounded-input border border-line" aria-hidden>
            <div className="grid aspect-[1200/630] place-items-center p-6" style={{ background: t.background, color: t.text, fontFamily: `"${t.font}", system-ui` }}>
              <span style={{ fontSize: 24, lineHeight: '30px', fontWeight: 700, textAlign: 'center' }}>{row.title}</span>
            </div>
            <div className="grid gap-1 bg-surface p-3">
              <span className="body-strong">{row.title}</span>
              <span className="small text-ink-muted">{doc.welcome.description || 'Fill in this form. It only takes a few minutes.'}</span>
            </div>
          </div>
          <div className="grid gap-2">
            <h2 id="share-og" className="heading m-0">How your link looks when shared</h2>
            <p className="body m-0 text-ink-muted">Chat apps and social media show a preview card with the title and description. The preview uses the form's welcome text.</p>
          </div>
        </section>
      </main>
    </div>
  );
}

/** QR code: 200px preview on white, ink modules, the Formivo mark in the centre on an 18% white square. */
function QrCard({ url, title }: { url: string; title: string }) {
  const toast = useToast();
  const preview = useRef<HTMLCanvasElement>(null);

  const draw = async (canvas: HTMLCanvasElement, px: number) => {
    // High error correction so the logo in the middle doesn't break scanning.
    await QRCode.toCanvas(canvas, url, { width: px, margin: 2, errorCorrectionLevel: 'H', color: { dark: '#17171C', light: '#FFFFFF' } });
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const box = Math.round(px * 0.18);
    const x = Math.round((px - box) / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, x, box, box);
    const img = new Image();
    img.src = '/brand/formivo-mark.svg';
    await img.decode().catch(() => undefined);
    const pad = Math.round(box * 0.12);
    ctx.drawImage(img, x + pad, x + pad, box - pad * 2, box - pad * 2);
  };

  useEffect(() => { if (preview.current) draw(preview.current, 200); }, [url]); // eslint-disable-line react-hooks/exhaustive-deps

  const download = async () => {
    const c = document.createElement('canvas');
    await draw(c, 1024);
    c.toBlob((b) => { if (b) { downloadFile(`${safeFileName(title)}-qr.png`, b, 'image/png'); toast.show('QR code downloaded'); } }, 'image/png');
  };

  return (
    <section className="fv-card grid content-start gap-4" aria-labelledby="share-qr">
      <h2 id="share-qr" className="title m-0 flex items-center gap-2"><QrCode strokeWidth={1.75} aria-hidden />QR code</h2>
      <p className="body m-0 text-ink-muted">For posters, flyers and tables.</p>
      <div className="justify-self-start rounded-input border border-line p-2" style={{ background: '#FFFFFF' }}>
        <canvas ref={preview} width={200} height={200} role="img" aria-label={`QR code for ${url}`} style={{ width: 200, height: 200, display: 'block' }} />
      </div>
      <button type="button" className="fv-btn fv-btn--secondary justify-self-start" onClick={download}><Download strokeWidth={1.75} aria-hidden />Download PNG</button>
    </section>
  );
}
