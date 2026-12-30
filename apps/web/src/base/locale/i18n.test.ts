import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from './i18n.ts';

function group(offline: readonly Locale[], first: () => Promise<unknown> = async () => undefined) {
  const loaded = new Set<Locale>();
  let onLoad = first;
  return {
    has: (locale: Locale) => loaded.has(locale),
    load: async (locale: Locale) => {
      const run = onLoad;
      onLoad = async () => undefined;
      await run();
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
    const { loadNextLocale, registerRouteCatalogs } = await start();
    const page = group([], () => loadNextLocale('sk'));
    await registerRouteCatalogs(page);
    expect(page.has('sk')).toBe(true);
  });

  it('waits for the texts of the language of the account, and not for those of another', async () => {
    const { isLoaded, loadLocale, loadNextLocale, registerRouteCatalogs } = await start();
    await loadLocale('cs');
    await loadNextLocale('sk');
    const late = { sk: Promise.withResolvers<void>(), cs: Promise.withResolvers<void>() };
    const page = group([]);
    const load = async (locale: Locale) => {
      if (locale !== 'en') await late[locale].promise;
      await page.load(locale);
    };
    let isOpen = false;
    const opened = registerRouteCatalogs({ ...page, load }).then(() => {
      isOpen = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(isOpen).toBe(false);
    late.sk.resolve();
    await opened;
    expect([isLoaded('sk'), isLoaded('cs')]).toEqual([true, false]);
    late.cs.resolve();
    await vi.waitFor(() => expect(isLoaded('cs')).toBe(true));
  });

  it('opens a page also when the texts of the language of the account are missing', async () => {
    const { isLoaded, loadNextLocale, registerRouteCatalogs } = await start();
    await loadNextLocale('sk');
    await registerRouteCatalogs(group(['sk']));
    expect([isLoaded('en'), isLoaded('sk')]).toEqual([true, false]);
  });
});
