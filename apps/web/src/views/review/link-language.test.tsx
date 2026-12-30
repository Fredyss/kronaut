// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { COLD } from '../../composer/compose/testing.tsx';

const slovak = vi.hoisted(() => Promise.withResolvers<void>());

vi.mock('@kronaut/i18n/messages/sk', async (original) => {
  await slovak.promise;
  return original();
});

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

it('keeps the language that the reviewer picks before the one of the link is there', async () => {
  await openLinkIn('sk');
  const list = screen.getByLabelText<HTMLSelectElement>('Language');
  await waitFor(() => expect(list.options[2]?.disabled).toBe(false));
  fireEvent.change(list, { target: { value: 'cs' } });
  await waitFor(() => expect(document.documentElement.lang).toBe('cs'));
  slovak.resolve();
  await waitFor(() =>
    expect(screen.getAllByRole<HTMLOptionElement>('option')[1]?.disabled).toBe(false),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(document.documentElement.lang).toBe('cs');
});
