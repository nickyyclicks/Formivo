import { useEffect, useState } from 'react';

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Re-render when the app switches between light and dark. */
export function useIsDark(): boolean {
  const system = useMediaQuery('(prefers-color-scheme: dark)');
  const [attr, setAttr] = useState(() => document.documentElement.getAttribute('data-theme'));
  useEffect(() => {
    const obs = new MutationObserver(() => setAttr(document.documentElement.getAttribute('data-theme')));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);
  return attr ? attr === 'dark' : system;
}
