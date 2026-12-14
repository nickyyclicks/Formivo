import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import fieldTile from '../assets/patterns/pattern-field-tile.svg';
import { useAuth } from '../hooks/useAuth';

/** 404 (DESIGN.md §7.9): field-tile pattern band, "This page doesn't exist", Go to your forms. */
export default function NotFound() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex h-16 max-w-app items-center px-5 md:px-8"><Logo /></header>
      <div className="h-40 md:h-56" aria-hidden style={{ backgroundImage: `url("${fieldTile}")`, backgroundSize: '240px auto' }} />
      <main className="fv-empty">
        <h1 className="display-m m-0">This page doesn't exist</h1>
        <p className="body-l">The link may be old or mistyped.</p>
        <Link to={user ? '/forms' : '/'} className="fv-btn fv-btn--primary">{user ? 'Go to your forms' : 'Go to the home page'}</Link>
      </main>
    </div>
  );
}
