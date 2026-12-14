import { useMediaQuery } from '../hooks/useMediaQuery';

/** "Made with Formivo" growth link (DESIGN.md §10). Opens the landing page with a referral tag. */
export function MadeWith({ slug, onDark, className = '' }: { slug?: string; onDark?: boolean; className?: string }) {
  const compact = useMediaQuery('(max-width: 419px)');
  const href = `/?ref=badge${slug ? `&form=${encodeURIComponent(slug)}` : ''}`;
  return (
    <a href={href} target="_blank" rel="noopener" className={`fv-madewith ${compact ? 'fv-madewith--compact' : ''} ${onDark ? 'fv-madewith--on-dark' : ''} ${className}`}>
      <img src="/brand/formivo-mark.svg" alt="" />
      Made with Formivo
      <span>— create your own free form</span>
    </a>
  );
}
