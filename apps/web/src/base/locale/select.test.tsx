// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { LocaleContext } from './context.ts';
import { loadLocale } from './i18n.ts';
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
