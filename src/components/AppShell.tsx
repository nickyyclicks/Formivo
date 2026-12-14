import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cookie, LogOut, Moon, Settings, Sun, Monitor } from 'lucide-react';
import { Logo } from './ui/Logo';
import { Avatar } from './ui/Avatar';
import { Menu, MenuItem } from './ui/Menu';
import { useAuth } from '../hooks/useAuth';
import { applyThemePref, getThemePref, type ThemePref } from '../hooks/useThemePref';
import { openCookieSettings } from '../lib/consent';
import { useToast } from '../hooks/useToast';

/** App shell (DESIGN.md §7.1): 64px top bar on surface, logo left, search centre (dashboard), avatar menu right. No sidebar. */
export function AppShell({ children, search }: { children: ReactNode; search?: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-app items-center gap-4 px-4 md:px-8">
          <Logo to="/forms" />
          <div className="flex flex-1 justify-center">{search}</div>
          <UserMenu />
        </div>
      </header>
      {children}
    </div>
  );
}

export function UserMenu() {
  const { user, signOut, updateProfile } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  if (!user) return null;
  const setTheme = (t: ThemePref) => {
    applyThemePref(t);
    updateProfile({ theme: t }).catch(() => undefined);
    toast.show(t === 'system' ? 'Theme follows your device' : `${t === 'dark' ? 'Dark' : 'Light'} theme on`);
  };
  const cur = getThemePref();
  return (
    <Menu label="Account menu" trigger={(p) => (
      <button type="button" {...p} className="rounded-pill" aria-label="Account menu"><Avatar id={user.id} email={user.email ?? '?'} /></button>
    )}>
      {(close) => (
        <>
          <div className="fv-menu__label">{user.email}</div>
          <MenuItem icon={<Settings strokeWidth={1.75} />} onSelect={() => { close(); nav('/account'); }}>Account</MenuItem>
          <div className="fv-menu__sep" />
          <div className="fv-menu__label">Theme</div>
          <MenuItem icon={<Monitor strokeWidth={1.75} />} onSelect={() => { close(); setTheme('system'); }}>System{cur === 'system' ? ' (on)' : ''}</MenuItem>
          <MenuItem icon={<Sun strokeWidth={1.75} />} onSelect={() => { close(); setTheme('light'); }}>Light{cur === 'light' ? ' (on)' : ''}</MenuItem>
          <MenuItem icon={<Moon strokeWidth={1.75} />} onSelect={() => { close(); setTheme('dark'); }}>Dark{cur === 'dark' ? ' (on)' : ''}</MenuItem>
          <div className="fv-menu__sep" />
          <MenuItem icon={<Cookie strokeWidth={1.75} />} onSelect={() => { close(); openCookieSettings(); }}>Cookie settings</MenuItem>
          <MenuItem icon={<LogOut strokeWidth={1.75} />} onSelect={async () => { close(); await signOut(); nav('/'); toast.show('Logged out'); }}>Log out</MenuItem>
        </>
      )}
    </Menu>
  );
}
