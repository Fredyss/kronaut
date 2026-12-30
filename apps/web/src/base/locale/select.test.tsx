// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from './i18n.ts';

// A language that is loaded once stays loaded, so every test starts with new modules.
beforeEach(() => vi.resetModules());
afterEach(cleanup);

async function modules() {
  const { LocaleContext } = await import('./context.ts');
  const { LocaleSelect } = await import('./select.tsx');
  return { LocaleContext, LocaleSelect, ...(await import('./i18n.ts')) };
}

it('offers a language once its texts are there, so that a pick never waits for them', async () => {
  const { LocaleContext, LocaleSelect } = await modules();
  render(
    <LocaleContext value={{ locale: 'en', choose: () => undefined }}>
      <LocaleSelect id="language" />
    </LocaleContext>,
  );
  const options = screen.getAllByRole<HTMLOptionElement>('option');
  expect(options.map(({ value, disabled }) => [value, disabled])).toEqual([
    ['en', false],
    ['sk', true],
    ['cs', true],
  ]);
  await waitFor(() => expect(options.some(({ disabled }) => disabled)).toBe(false));
});

it('shows what is saved in an account, and without one what the page is in', async () => {
  const { LocaleContext, LocaleSelect } = await modules();
  render(
    <LocaleContext value={{ locale: 'en', wanted: 'sk', choose: () => undefined }}>
      <LocaleSelect id="account" saved="sk" />
      <LocaleSelect id="review" />
    </LocaleContext>,
  );
  const lists = screen.getAllByRole<HTMLSelectElement>('combobox');
  expect(lists.map(({ value }) => value)).toEqual(['sk', 'en']);
});

describe('while another page loads texts of its own', () => {
  async function listBeside(load: () => Promise<void>) {
    const { LocaleContext, LocaleSelect, loadLocale, registerRouteCatalogs } = await modules();
    await Promise.all([loadLocale('sk'), loadLocale('cs')]);
    const list = (locale: Locale) => (
      <LocaleContext value={{ locale, choose: () => undefined }}>
        <LocaleSelect id="language" />
      </LocaleContext>
    );
    const { rerender } = render(list('en'));
    const loaded = new Set<Locale>(['en']);
    await registerRouteCatalogs({
      has: (locale) => loaded.has(locale),
      load: async (locale) => {
        if (loaded.has(locale)) return;
        await load();
        loaded.add(locale);
      },
      apply: () => undefined,
    });
    rerender(list('en'));
    const off = () => screen.getAllByRole<HTMLOptionElement>('option').map((o) => o.disabled);
    expect(off()).toEqual([false, true, true]);
    return off;
  }

  it('offers the languages again when they are there', async () => {
    const late = Promise.withResolvers<void>();
    const off = await listBeside(() => late.promise);
    late.resolve();
    await waitFor(() => expect(off()).toEqual([false, false, false]));
  });

  it('tries again when the person comes to the list', async () => {
    let isOnline = false;
    const off = await listBeside(async () => {
      if (!isOnline) throw new Error('offline');
    });
    isOnline = true;
    fireEvent.focus(screen.getByRole('combobox'));
    await waitFor(() => expect(off()).toEqual([false, false, false]));
  });
});
