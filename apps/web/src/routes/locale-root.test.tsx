// @vitest-environment happy-dom
import { screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { APP, meIn, openPage } from '../lists/second-factor/testing.tsx';

vi.mock('@kronaut/i18n/messages/sk', () => {
  throw new Error('offline');
});

afterEach(() => vi.restoreAllMocks());

it('shows a page in English when the language of the account cannot be loaded', async () => {
  openPage('/settings/account', { factor: APP, me: () => meIn('sk', APP) });
  expect(await screen.findByRole('button', { name: 'Change password' })).toBeDefined();
  expect(document.documentElement.lang).toBe('en');
});

it('starts in English when the language of the browser cannot be loaded', async () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['sk']);
  openPage('/login', { factor: APP });
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeDefined();
  expect(document.documentElement.lang).toBe('en');
});
