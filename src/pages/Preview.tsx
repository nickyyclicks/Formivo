import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import type { FormRow } from '../types/form';
import { getForm } from '../lib/formsApi';
import { friendlyError } from '../lib/supabase';
import { FormRenderer } from '../components/runtime/FormRenderer';
import { ErrorState } from '../components/ui/Empty';
import { Skel } from '../components/ui/Skeleton';

/** Full-screen preview of the draft. Nothing is saved. */
export default function Preview() {
  const { id = '' } = useParams();
  const [row, setRow] = useState<FormRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  useEffect(() => { getForm(id).then(setRow).catch((e) => setError(friendlyError(e))); }, [id]);

  if (error) return <main className="grid min-h-screen place-items-center bg-canvas"><div className="fv-card"><ErrorState message={error} /></div></main>;
  if (!row) return <div className="grid min-h-screen place-items-center bg-canvas"><Skel style={{ height: 300, width: 520 }} /></div>;
  return (
    <>
      <FormRenderer key={run} doc={row.doc} mode="preview" slug={row.slug} />
      <div className="fixed right-4 top-4 z-20 flex gap-2">
        <span className="fv-chip self-center">Preview: answers aren't saved</span>
        <button type="button" className="fv-btn fv-btn--secondary fv-btn--sm" onClick={() => setRun((r) => r + 1)}>Start over</button>
        <Link to={`/forms/${id}/edit`} className="fv-btn fv-btn--primary fv-btn--sm"><X strokeWidth={1.75} aria-hidden />Close preview</Link>
      </div>
    </>
  );
}
