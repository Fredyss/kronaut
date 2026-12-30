import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from './i18n.ts';

function group(offline: readonly Locale[], onLoad: () => Promise<unknown> = async () => undefined) {
  const loaded = new Set<Locale>();
  return {
    has: (locale: Locale) => loaded.has(locale),
    load: async (locale: Locale) => {
      await onLoad();
      if (offline.includes(locale)) throw new Error('offline');
      loaded.add(locale);
    },
    apply: () => undefined,
  };
}

// A language that is loaded once stays loaded, so every test starts with a new module.
beforeEach(() => vi.resetModules());
const start = () => import('./i18n.ts');

describe('i18n', () => {
  it('loads a locale before it can be applied', async () => {
    const i18n = await start();
    expect(() => i18n.applyLocale('cs')).toThrow();
    await i18n.loadLocale('cs');
    i18n.applyLocale('cs');
    expect(i18n.m.account_logout()).toBe('Odhlásit se');
    i18n.applyLocale('en');
    expect(i18n.m.account_logout()).toBe('Sign out');
  });

  it('opens a page without the texts of a language that it is not in', async () => {
    const { isLoaded, loadLocale, registerRouteCatalogs } = await start();
    await loadLocale('cs');
    await expect(registerRouteCatalogs(group(['en']))).rejects.toThrow('offline');
    expect(isLoaded('cs')).toBe(true);
    await registerRouteCatalogs(group(['cs']));
    expect(isLoaded('en')).toBe(true);
    expect(isLoaded('cs')).toBe(false);
  });

  it('gives a page the texts of a language that comes while the page loads', async () => {
    const { loadLocale, registerRouteCatalogs } = await start();
    const page = group([], () => loadLocale('sk'));
    await registerRouteCatalogs(page);
    expect(page.has('sk')).toBe(true);
  });
});
