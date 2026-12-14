import { Link } from 'react-router-dom';
import { useIsDark } from '../../hooks/useMediaQuery';

/** Logo lockup (DESIGN.md §13): 28px high in the top bar; the dark file in dark mode. */
export function Logo({ to = '/', height = 28 }: { to?: string; height?: number }) {
  const dark = useIsDark();
  return (
    <Link to={to} className="inline-flex items-center rounded-xs" aria-label="Formivo home">
      <img src={dark ? '/brand/formivo-lockup-dark.svg' : '/brand/formivo-lockup.svg'} alt="Formivo" style={{ height }} />
    </Link>
  );
}
