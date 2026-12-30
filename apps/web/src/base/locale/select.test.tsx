// @vitest-environment happy-dom
import { render, screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { LocaleContext } from './context.ts';
import { loadLocale } from './i18n.ts';
import { LocaleSelect } from './select.tsx';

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
