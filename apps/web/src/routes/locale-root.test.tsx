// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { COLD } from '../composer/compose/testing.tsx';

vi.mock('@kronaut/i18n/messages/sk', () => {
  throw new Error('offline');
});

beforeEach(() => vi.resetModules());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const language = () => document.documentElement.lang;
const wait = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

// No language but English is loaded in a test that starts here.
async function open(path: string, locale = 'en', saving?: Promise<Response>) {
  const { APP, meIn, openPage } = await import('../lists/second-factor/testing.tsx');
  let theirs = locale;
  const page = openPage(path, {
    factor: APP,
    me: () => meIn(theirs, APP),
    replies: {
      '/v1/me': () => {
        if (saving !== undefined) return saving;
        theirs = 'cs';
        return meIn(theirs, APP);
      },
    },
  });
  const fromAnotherTab = async (next: string) => {
    theirs = next;
    await act(page.askAgain);
  };
  return { ...page, fromAnotherTab };
}

it('shows a page in English when the language of the account cannot be loaded', async () => {
  await open('/settings/account', 'sk');
  expect(await screen.findByRole('button', { name: 'Change password' }, COLD)).toBeDefined();
  expect(language()).toBe('en');
});

it('starts in English when the language of the browser cannot be loaded', async () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['sk']);
  await open('/login');
  expect(await screen.findByRole('button', { name: 'Sign in' }, COLD)).toBeDefined();
  expect(language()).toBe('en');
});

it('stays as it is when a language is picked that is not loaded', async () => {
  await open('/settings/account');
  const list = await screen.findByLabelText('Language', {}, COLD);
  fireEvent.change(list, { target: { value: 'sk' } });
  await wait();
  expect(await screen.findByRole('button', { name: 'Change password' })).toBeDefined();
  expect(language()).toBe('en');
});

const late = () => new Promise<void>(() => undefined);

it.each([
  ['are late', late, undefined],
  ['do not come', () => Promise.reject(new Error('offline')), undefined],
  ['are late, and the server too', late, new Promise<Response>(() => undefined)],
])(
  'saves a pick also while the texts of another page %s, and shows it on the next page',
  async (...given) => {
    const [, first, saving] = given;
    const { registerRouteCatalogs } = await import('../base/locale/i18n.ts');
    const { history, sent } = await open('/settings/account', 'en', saving);
    const list = await screen.findByLabelText<HTMLSelectElement>('Language', {}, COLD);
    await waitFor(() => expect(list.options[2]?.disabled).toBe(false));
    // What pointing at a link in the menu does: the page of the link loads, with texts of its own.
    const loaded = new Set(['en']);
    let load = first;
    await registerRouteCatalogs({
      has: (locale) => loaded.has(locale),
      load: async (locale) => {
        if (loaded.has(locale)) return;
        await load();
        loaded.add(locale);
      },
      apply: () => undefined,
    });
    fireEvent.change(list, { target: { value: 'cs' } });
    await waitFor(() => expect(sent).toEqual([{ path: '/v1/me', body: { locale: 'cs' } }]));
    expect(list.value).toBe('cs');
    expect(language()).toBe('en');
    load = async () => undefined;
    await act(async () => history.push('/settings/approvals'));
    await waitFor(() => expect(language()).toBe('cs'), COLD);
  },
);

it('loads the language of the account before the next page', async () => {
  const { history, fromAnotherTab } = await open('/second-factor');
  await screen.findByRole('heading', {}, COLD);
  await fromAnotherTab('cs');
  await wait();
  expect(language()).toBe('en');
  await act(async () => history.push('/settings/approvals'));
  await waitFor(() => expect(language()).toBe('cs'), COLD);
});

it('turns to it on the start page also after a page that does not exist', async () => {
  await open('/nope', 'cs');
  fireEvent.click(await screen.findByRole('link', { name: 'Go to the start page' }, COLD));
  await waitFor(() => expect(language()).toBe('cs'), COLD);
});

it('comes with a page that does not exist too', async () => {
  const { loadLocale } = await import('../base/locale/i18n.ts');
  await loadLocale('cs');
  const { history, fromAnotherTab } = await open('/settings/account');
  await screen.findByRole('button', { name: 'Change password' }, COLD);
  await fromAnotherTab('cs');
  await act(async () => history.push('/settings/account/nope'));
  await waitFor(() => expect(language()).toBe('cs'), COLD);
});

it('keeps the page when only its search changes', async () => {
  const { loadLocale } = await import('../base/locale/i18n.ts');
  await loadLocale('cs');
  const { history, fromAnotherTab } = await open('/second-factor');
  const heading = await screen.findByRole('heading', {}, COLD);
  await fromAnotherTab('cs');
  await act(async () => history.push('/second-factor?add=passkey'));
  await wait();
  expect(history.location.search).toContain('add');
  expect(heading.isConnected).toBe(true);
  expect(language()).toBe('en');
});
