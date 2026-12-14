import type { ReactNode } from 'react';
import { Logo } from '../../components/ui/Logo';
import hero from '../../assets/patterns/pattern-hero.svg';

/** Auth split layout (DESIGN.md §7.3): form left (max 400px), onboarding-hero pattern on sun right, ≥1024px. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6">
        <Logo />
        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">{children}</main>
      </div>
      <div className="hidden items-center justify-center bg-sun p-12 lg:flex" aria-hidden>
        <img src={hero} alt="" className="w-full max-w-[560px]" />
      </div>
    </div>
  );
}
