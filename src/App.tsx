import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { RequireAuth } from './components/RequireAuth';
import { CookieBanner } from './components/CookieBanner';
import { useAuth } from './hooks/useAuth';

// Each page is its own download, so the public form and landing page load fast.
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const NewPassword = lazy(() => import('./pages/auth/NewPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Builder = lazy(() => import('./pages/builder/Builder'));
const Preview = lazy(() => import('./pages/Preview'));
const PublicForm = lazy(() => import('./pages/PublicForm'));
const Account = lazy(() => import('./pages/Account'));
const Privacy = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Terms })));
const NotFound = lazy(() => import('./pages/NotFound'));

export function App() {
  const loc = useLocation();
  const { recovering } = useAuth();
  const onPublicForm = loc.pathname.startsWith('/f/') || loc.pathname.endsWith('/preview');

  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  // After clicking a password-reset link, send people to "choose a new password".
  if (recovering && loc.pathname !== '/reset/new') return <Navigate to="/reset/new" replace />;

  return (
    <>
      <Suspense fallback={<div className="min-h-screen bg-canvas" aria-busy="true" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/reset" element={<ResetPassword />} />
          <Route path="/reset/new" element={<NewPassword />} />
          <Route path="/forms" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/forms/:id" element={<Navigate to="edit" replace />} />
          <Route path="/forms/:id/edit" element={<RequireAuth><Builder tab="build" /></RequireAuth>} />
          <Route path="/forms/:id/share" element={<RequireAuth><Builder tab="share" /></RequireAuth>} />
          <Route path="/forms/:id/responses" element={<RequireAuth><Builder tab="responses" /></RequireAuth>} />
          <Route path="/forms/:id/preview" element={<RequireAuth><Preview /></RequireAuth>} />
          <Route path="/f/:slug" element={<PublicForm />} />
          <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {/* On public forms the banner shows only on the thank-you screen (DESIGN.md §10). */}
      {!onPublicForm && <CookieBanner />}
    </>
  );
}
