// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { COLD } from '../../composer/compose/testing.tsx';

beforeEach(() => vi.resetModules());
afterEach(cleanup);

async function openLinkIn(language: string): Promise<void> {
  const { start } = await import('./testing.tsx');
  start('/review#good-token').state.language = language;
  await screen.findByText('Spring sale', {}, COLD);
}

it('turns to the language of the link once its texts are there', async () => {
  await openLinkIn('cs');
  await waitFor(() => expect(document.documentElement.lang).toBe('cs'));
  expect(await screen.findByText('Komentáře')).toBeDefined();
});

it('keeps the first language when the reviewer goes back to it', async () => {
  await openLinkIn('cs');
  await screen.findByText('Komentáře');
  fireEvent.change(screen.getByLabelText('Jazyk'), { target: { value: 'en' } });
  await screen.findByText('Comments');
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(document.documentElement.lang).toBe('en');
});

it.each([
  ['cs', ['cs']],
  ['en', ['cs', 'en']],
])(
  'keeps %s when the reviewer picks it before the language of the link is there',
  async (...given) => {
    const [last, picks] = given;
    const { promise: comes, resolve: arrive } = Promise.withResolvers<void>();
    vi.doMock('@kronaut/i18n/messages/sk', async (original) => {
      await comes;
      return original();
    });
    await openLinkIn('sk');
    const list = () => screen.getByLabelText<HTMLSelectElement>(/^(Language|Jazyk)$/);
    const isOff = (index: number) => list().options[index]?.disabled;
    await waitFor(() => expect(isOff(2)).toBe(false));
    for (const pick of picks) {
      fireEvent.change(list(), { target: { value: pick } });
      await waitFor(() => expect(document.documentElement.lang).toBe(pick));
    }
    expect(isOff(1)).toBe(true);
    arrive();
    await waitFor(() => expect(isOff(1)).toBe(false));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(document.documentElement.lang).toBe(last);
  },
);
