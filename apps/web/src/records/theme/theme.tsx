import { buttonVariants } from '@kronaut/ui';
import { useSyncExternalStore } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { Icon } from '../../base/ui/icon.tsx';

export const THEMES = ['system', 'light', 'dark'] as const;

export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = 'kronaut.theme';

export function storedTheme(): Theme {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(theme: Theme): void {
  const classes = document.documentElement.classList;
  classes.toggle('light', theme === 'light');
  classes.toggle('dark', theme === 'dark');
}

function storeTheme(theme: Theme): void {
  try {
    if (theme === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
}

const listeners = new Set<() => void>();
let current: Theme | null = null;

function darkQuery(): MediaQueryList | null {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const query = darkQuery();
  query?.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    query?.removeEventListener('change', listener);
  };
}

function snapshot(): Theme {
  current ??= storedTheme();
  return current;
}

function shownSnapshot(): 'light' | 'dark' {
  const theme = snapshot();
  if (theme !== 'system') return theme;
  return darkQuery()?.matches ? 'dark' : 'light';
}

export function chooseTheme(theme: Theme): void {
  applyTheme(theme);
  storeTheme(theme);
  current = theme;
  for (const listener of listeners) listener();
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, snapshot);
}

function ThemeIcon({ theme }: { readonly theme: 'light' | 'dark' }) {
  if (theme === 'light') {
    return (
      <Icon>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </Icon>
    );
  }
  return (
    <Icon>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
    </Icon>
  );
}

export function ThemeToggle() {
  const shown = useSyncExternalStore(subscribe, shownSnapshot);
  return (
    <button
      type="button"
      aria-label={shown === 'dark' ? m.theme_dark() : m.theme_light()}
      onClick={() => chooseTheme(shown === 'dark' ? 'light' : 'dark')}
      className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'size-8' })}
    >
      <ThemeIcon theme={shown} />
    </button>
  );
}
