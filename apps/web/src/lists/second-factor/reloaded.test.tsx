// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '../../base/locale/i18n.ts';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  changePassword,
  click,
  endRequests,
  failure,
  KEY,
  meIn,
  NONE,
  never,
  openPage,
  PHONE,
  RIGHT,
  removePhone,
  withPasskeyBrowser,
} from './testing.tsx';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
  WebAuthnAbortService: { cancelCeremony: vi.fn() },
}));

withPasskeyBrowser();
beforeEach(() => loadLocale('sk'));

const UNSURE = /^Kronaut couldn't confirm this change, so it may be done already/;
const SIGNED_OUT = /^You were signed out while your second step was being changed/;
const BOTH_UNSURE =
  /^You were signed out while your password and your second step were being changed/;
// A real reload forgets everything but the storage of the tab.
async function reload(): Promise<void> {
  const kept = { ...sessionStorage };
  cleanup();
  await endRequests();
  sessionStorage.clear();
  for (const [key, value] of Object.entries(kept)) sessionStorage.setItem(key, value);
}

async function removeUntil(answer: () => Response | Promise<Response>) {
  const { sent } = openPage('/settings/account', {
    ...{ factor: BOTH, items: [PHONE], replies: { 'passkeys/pky_1/remove': answer } },
  });
  await removePhone();
  await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
}

const codesArrive = () => removeUntil(() => Response.json({ recoveryCodes: CODES }));

describe('a page loaded again in the middle of a sign-in change (AUTH-07)', () => {
  it('says that the change may be done', async () => {
    await removeUntil(never);
    await reload();
    openPage('/settings/account', { factor: APP });
    expect(await alertText()).toMatch(UNSURE);
  });

  it('says so on the setup page too', async () => {
    const { sent } = openPage('/second-factor?add=passkey', {
      ...{ factor: { ...NONE, ...RIGHT }, replies: { passkeys: never } },
    });
    await click('Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys'));
    await reload();
    openPage('/second-factor?add=passkey', { factor: { ...KEY, ...RIGHT } });
    expect(await alertText()).toMatch(UNSURE);
  });

  it('says so for a new password in its own card, until the form is open', async () => {
    openPage('/settings/account', {
      ...{ factor: { ...NONE, needed: false }, replies: { 'password/change': never } },
    });
    await changePassword();
    await screen.findByText('Saving…');
    await reload();
    openPage('/settings/account', {
      factor: { ...NONE, needed: false },
      replies: { 'password/change': () => new Response(null, { status: 204 }) },
    });
    const card = await screen.findByRole('region', { name: 'Password' });
    expect(within(card).getByRole('alert').textContent).toMatch(/new password may work already/);
    await changePassword();
    expect(within(card).queryByRole('alert')).toBeNull();
    await click('Change password');
    await click('Cancel');
    expect(within(card).queryByRole('alert')).toBeNull();
  });

  it('says it once, not at every visit', async () => {
    await removeUntil(never);
    await reload();
    const { history } = openPage('/settings/account', { factor: APP });
    expect(await alertText()).toMatch(UNSURE);
    await act(async () => history.push('/settings/workspace'));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await act(async () => history.push('/settings/account'));
    await screen.findByRole('button', { name: 'Make new codes' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says nothing to the next person after signing out', async () => {
    await removeUntil(never);
    await reload();
    const { history } = openPage('/', {
      ...{ factor: APP, replies: { logout: () => new Response(null, { status: 204 }) } },
    });
    await click('Ada');
    await click('Sign out');
    await screen.findByRole('heading', { name: 'Sign in' });
    await act(async () => history.push('/settings/account'));
    await screen.findByRole('button', { name: 'Make new codes' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says so while new codes were not saved, but not once they were', async () => {
    await codesArrive();
    await screen.findByText(CODES[9] ?? '');
    await reload();
    openPage('/settings/account', { factor: APP });
    expect(await alertText()).toMatch(UNSURE);
    cleanup();
    await codesArrive();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'I saved them' }));
    await reload();
    openPage('/settings/account', { factor: APP });
    await screen.findByRole('button', { name: 'Make new codes' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says on the sign-in page both a lost password and codes that were not saved', async () => {
    const replies = {
      'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
      'password/change': () => failure(502, 'internal'),
    };
    openPage('/settings/account', { factor: BOTH, items: [PHONE], replies });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    await changePassword();
    await screen.findByText(/^Kronaut couldn't confirm the change/);
    await reload();
    openPage('/settings/account', { factor: APP, me: () => failure(401, 'unauthenticated') });
    expect((await screen.findByText(BOTH_UNSURE)).textContent).toMatch(/make new recovery codes/);
  });

  it('stays when a picked language could not be saved, and then the old one comes back', async () => {
    await removeUntil(never);
    await reload();
    const { history } = openPage('/settings/account', { factor: APP });
    expect(await alertText()).toMatch(UNSURE);
    const language = (await screen.findByLabelText('Language')) as HTMLSelectElement;
    await waitFor(() => expect(language.disabled).toBe(false));
    fireEvent.change(language, { target: { value: 'sk' } });
    expect(await screen.findByText('Jazyk sa neuložil. Skúste to znova.')).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(/^Túto zmenu nevieme potvrdiť/)).toBeTruthy();
    await act(async () => history.push('/settings/workspace'));
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
  });

  it('says it on the sign-in page when the session has ended', async () => {
    await removeUntil(never);
    await reload();
    openPage('/settings/account', { factor: APP, me: () => failure(401, 'unauthenticated') });
    expect(await screen.findByText(SIGNED_OUT)).toBeTruthy();
  });
});

describe('the advice after a lost device (AUTH-07)', () => {
  it('stays when a language from another tab arrives', async () => {
    const factor = { ...APP, ...RIGHT };
    let isSlovak = false;
    const { askAgain } = openPage('/second-factor?add=passkey', {
      ...{ factor, me: () => (isSlovak ? meIn('sk', factor) : undefined) },
      replies: { passkeys: () => Response.json({ id: 'pky_1', recoveryCodes: null }) },
    });
    await click('Create the passkey');
    await screen.findByRole('heading', { name: 'Did you lose a device?' });
    isSlovak = true;
    await act(askAgain);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByRole('heading', { name: 'Did you lose a device?' })).toBeTruthy();
  });
});
