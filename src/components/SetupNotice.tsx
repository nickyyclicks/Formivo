import { Empty } from './ui/Empty';
import { FieldStack } from './ui/FieldStack';

/** Shown instead of a crash when the Supabase settings are missing. */
export function SetupNotice() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-6">
      <div className="fv-card max-w-[520px]">
        <Empty art={<FieldStack pill="stack" colours={['blue', 'violet', 'sun']} className="w-40" />} title="Formivo isn't connected yet">
          Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see the README, step 3), then build the site again.
        </Empty>
      </div>
    </main>
  );
}
