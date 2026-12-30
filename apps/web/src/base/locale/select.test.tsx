// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LocaleContext } from './context.ts';
import { loadLocale, registerRouteCatalogs } from './i18n.ts';
import { LocaleSelect } from './select.tsx';

afterEach(cleanup);

it('offers a language once its texts are there, so that a pick never waits for them', async () => {
  await loadLocale('en');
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

it('shows what is saved in an account, and without one what the page is in', () => {
  render(
    <LocaleContext value={{ locale: 'en', wanted: 'sk', choose: () => undefined }}>
      <LocaleSelect id="account" saved="sk" />
      <LocaleSelect id="review" />
    </LocaleContext>,
  );
  const lists = screen.getAllByRole<HTMLSelectElement>('combobox');
  expect(lists.map(({ value }) => value)).toEqual(['sk', 'en']);
});

it('takes a pick only once all texts are there, when another page started to load meanwhile', async () => {
  await Promise.all([loadLocale('sk'), loadLocale('cs')]);
  const choose = vi.fn();
  render(
    <LocaleContext value={{ locale: 'en', choose }}>
      <LocaleSelect id="language" />
    </LocaleContext>,
  );
  const list = screen.getByRole<HTMLSelectElement>('combobox');
  const late = Promise.withResolvers<void>();
  const loaded = new Set(['en']);
  await registerRouteCatalogs({
    has: (locale) => loaded.has(locale),
    load: async (locale) => {
      if (loaded.has(locale)) return;
      await late.promise;
      loaded.add(locale);
    },
    apply: () => undefined,
  });
  fireEvent.change(list, { target: { value: 'sk' } });
  expect(choose).not.toHaveBeenCalled();
  expect([list.value, list.options[1]?.disabled]).toEqual(['en', true]);
  late.resolve();
  await waitFor(() => expect(list.options[1]?.disabled).toBe(false));
  fireEvent.change(list, { target: { value: 'sk' } });
  expect(choose).toHaveBeenCalledWith('sk');
});
