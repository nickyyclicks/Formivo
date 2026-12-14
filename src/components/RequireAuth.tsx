import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabaseConfigured } from '../lib/supabase';
import { Skel } from './ui/Skeleton';
import { SetupNotice } from './SetupNotice';

/** Sends logged-out visitors to /login and brings them back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (!supabaseConfigured) return <SetupNotice />;
  if (loading) return (
    <div className="min-h-screen bg-canvas" aria-busy="true">
      <div className="h-16 border-b border-line bg-surface" />
      <div className="mx-auto grid max-w-app gap-4 p-8"><Skel style={{ height: 38, width: 220 }} /><Skel style={{ height: 200 }} /></div>
    </div>
  );
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <>{children}</>;
}
