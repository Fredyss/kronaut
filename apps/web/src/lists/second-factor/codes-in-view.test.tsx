// @vitest-environment happy-dom
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '../../base/locale/i18n.ts';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  click,
  failure,
  KEY,
  NONE,
  openPage,
  PHONE,
  RIGHT,
  withPasskeyBrowser,
} from './testing.tsx';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));

withPasskeyBrowser();
afterEach(() => onlineManager.setOnline(true));

async function changePassword(): Promise<HTMLElement> {
  await click('Change password');
  const card = screen.getByRole('region', { name: 'Password' });
  for (const [label, value] of [
    ['Current password', 'old password'],
    ['New password', 'a much longer secret'],
    ['Repeat new password', 'a much longer secret'],
  ] as const) {
    fireEvent.change(within(card).getByLabelText(label), { target: { value } });
  }
  fireEvent.click(within(card).getByRole('button', { name: 'Save' }));
  return card;
}

const UNSURE = /^You were signed out while your second step was being changed/;

describe('an answer that got lost with the new cookie of the session (AUTH-07)', () => {
  it('is explained on the sign-in page after a removal', async () => {
    const { history, become } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => {
          become(null);
          return failure(502, 'internal');
        },
      },
    });
    await click('Remove Phone');
    await click('Remove');
    expect(await screen.findByText(UNSURE, undefined, { timeout: 3000 })).toBeTruthy();
    expect(history.location.pathname).toBe('/login');
  });

  it('is explained on the sign-in page after a first passkey', async () => {
    const { become } = openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
      replies: {
        passkeys: () => {
          become(null);
          return failure(502, 'internal');
        },
      },
    });
    await click('Create the passkey');
    expect(await screen.findByText(UNSURE, undefined, { timeout: 3000 })).toBeTruthy();
  });

  it('is explained also when the server comes back only later', async () => {
    let isDown = false;
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      me: () => (isDown ? failure(502, 'internal') : undefined),
      replies: {
        'passkeys/pky_1/remove': () => {
          const answer = isDown ? failure(401, 'unauthenticated') : failure(502, 'internal');
          isDown = true;
          return answer;
        },
      },
    });
    await click('Remove Phone');
    await click('Remove');
    await alertText();
    const again = screen.getByRole('button', { name: 'Remove' });
    await waitFor(() => expect(again.getAttribute('aria-disabled')).toBe('false'), {
      timeout: 8000,
    });
    await click('Remove');
    expect(await screen.findByText(UNSURE)).toBeTruthy();
  }, 15_000);

  it('is explained after a change of the password, with its own text', async () => {
    const { become } = openPage('/settings/account', {
      factor: { ...NONE, needed: false },
      replies: {
        'password/change': () => {
          become(null);
          return failure(502, 'internal');
        },
      },
    });
    await changePassword();
    const text = /^You were signed out while your new password was being saved/;
    expect(await screen.findByText(text, undefined, { timeout: 3000 })).toBeTruthy();
  });

  it('is forgotten once the session has answered again', async () => {
    const answers = [failure(502, 'internal'), failure(401, 'unauthenticated')];
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => answers.shift() ?? failure(500, 'internal') },
    });
    await click('Remove Phone');
    await click('Remove');
    await alertText();
    await click('Remove');
    expect(await screen.findByText('Your session has expired. Sign in again.')).toBeTruthy();
  });

  it('is not suspected when the server ended the session for wrong proofs', async () => {
    const { become } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => {
          become(null);
          return failure(401, 'unauthenticated');
        },
      },
    });
    await click('Remove Phone');
    await click('Remove');
    expect(await screen.findByText('Your session has expired. Sign in again.')).toBeTruthy();
  });
});

describe('recovery codes on the screen (AUTH-07)', () => {
  it('hold the page until they are saved, and say why', async () => {
    const { history } = openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
      replies: { passkeys: () => Response.json({ id: 'pky_1', recoveryCodes: CODES }) },
    });
    await click('Create the passkey');
    const title = await screen.findByRole('heading', { name: 'Save your recovery codes' });
    await waitFor(() => expect(document.activeElement).toBe(title));
    await act(async () => history.push('/settings/account'));
    expect(await alertText()).toMatch(/^Save these codes first/);
    expect(history.location.pathname).toBe('/second-factor');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await act(async () => history.push('/settings/account'));
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
  });
});

describe('signing out (AUTH-07)', () => {
  it('waits until new codes are saved, and says why', async () => {
    const { sent } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        logout: () => new Response(null, { status: 204 }),
      },
    });
    await click('Remove Phone');
    await click('Remove');
    await screen.findByText(CODES[9] ?? '');
    await click('Ada');
    await click('Sign out');
    expect(await screen.findByText(/^Your new recovery codes aren't saved yet/)).toBeTruthy();
    expect(sent.some(({ path }) => path === 'logout')).toBe(false);
    for (const dismiss of screen.getAllByRole('button', { name: 'Dismiss' }))
      fireEvent.click(dismiss);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Sign out');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('logout'));
  });
});

describe('a change on its way (AUTH-07)', () => {
  it('makes signing out wait, with a text that fits', async () => {
    const held = Promise.withResolvers<Response>();
    const { sent } = openPage('/settings/account', {
      ...{ factor: { ...KEY, needed: false }, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => held.promise },
    });
    await click('Remove Phone');
    await click('Remove');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    await click('Ada');
    await click('Sign out');
    expect(await screen.findByText(/^Wait a moment, your change is still/)).toBeTruthy();
    expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove');
    held.resolve(Response.json({ recoveryCodes: null }));
    await screen.findByText(/^You have no passkey yet|^Passkeys$/);
    for (const dismiss of screen.getAllByRole('button', { name: 'Dismiss' })) {
      fireEvent.click(dismiss);
    }
  });

  it('keeps the form of a new password, so that a lost answer is said there', async () => {
    const held = Promise.withResolvers<Response>();
    const { history, sent } = openPage('/settings/account', {
      ...{ factor: { ...NONE, needed: false }, replies: { 'password/change': () => held.promise } },
    });
    const card = await changePassword();
    await waitFor(() => expect(sent.at(-1)?.path).toBe('password/change'));
    const cancel = within(card).getByRole('button', { name: 'Cancel' }) as HTMLButtonElement;
    expect(cancel.disabled).toBe(true);
    await act(async () => history.push('/'));
    expect(history.location.pathname).toBe('/settings/account');
    held.resolve(failure(502, 'internal'));
    expect((await within(card).findByRole('alert')).textContent).toMatch(/^Kronaut couldn't/);
    expect(cancel.disabled).toBe(false);
  });

  it('is not a new name: its form can be closed without a network', async () => {
    openPage('/settings/account', {
      ...{
        factor: APP,
        items: [PHONE],
        replies: { 'passkeys/pky_1': () => new Promise(() => {}) },
      },
    });
    await click('Rename Phone');
    fireEvent.change(await screen.findByLabelText('Password', { selector: 'input' }), {
      target: { value: 'secret' },
    });
    fireEvent.change(screen.getByLabelText('Authenticator code'), { target: { value: '123456' } });
    act(() => onlineManager.setOnline(false));
    await click('Rename');
    await click('Cancel');
    expect(await screen.findByRole('button', { name: 'Rename Phone' })).toBeTruthy();
  });
});

describe('the language on the account page (AUTH-07)', () => {
  it("can't change before the codes are there and saved, because that builds the page again", async () => {
    const held = Promise.withResolvers<Response>();
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => held.promise },
    });
    const language = (await screen.findByLabelText('Language')) as HTMLSelectElement;
    expect(language.disabled).toBe(false);
    await click('Remove Phone');
    await click('Remove');
    await waitFor(() => expect(language.disabled).toBe(true));
    held.resolve(Response.json({ recoveryCodes: CODES }));
    await screen.findByText(CODES[9] ?? '');
    expect(language.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    await waitFor(() => expect(language.disabled).toBe(false));
  });

  it('that was changed in another tab waits until the codes are saved', async () => {
    await loadLocale('sk');
    let isSlovak = false;
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      me: () =>
        isSlovak
          ? Response.json({
              user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'sk' },
              ...{ secondFactor: APP, workspaces: [], closedWorkspaces: [] },
            })
          : undefined,
      replies: {
        'passkeys/pky_1/remove': () => {
          isSlovak = true;
          return Response.json({ recoveryCodes: CODES });
        },
      },
    });
    await click('Remove Phone');
    await click('Remove');
    await screen.findByText(CODES[9] ?? '');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(CODES[9] ?? '')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    expect(screen.getByText(CODES[9] ?? '')).toBeTruthy();
    await click('Done');
    expect(await screen.findByRole('heading', { name: 'Účet', level: 2 })).toBeTruthy();
  });
});

describe('a change that failed (AUTH-07)', () => {
  it('lets the person go while the page still loads the new state', async () => {
    const lists = [Response.json({ host: 'k.example.test', items: [PHONE] })];
    const { history } = openPage('/settings/account', {
      ...{ factor: BOTH, list: () => lists.shift() ?? new Promise(() => undefined) },
      replies: { 'passkeys/pky_1/remove': () => failure(500, 'internal') },
    });
    await click('Remove Phone');
    await click('Remove');
    expect(await alertText()).toMatch(/^Kronaut couldn't confirm this change/);
    await act(async () => history.push('/second-factor'));
    expect(history.location.pathname).toBe('/second-factor');
  });

  it('fails at once without a network, instead of holding the page', async () => {
    const { history } = openPage('/settings/account', {
      ...{ factor: APP, replies: { 'recovery-codes': () => Promise.reject(new TypeError('x')) } },
    });
    await click('Make new codes');
    const type = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label, { selector: 'input' }), { target: { value } });
    await screen.findByLabelText('Password', { selector: 'input' });
    type('Password', 'correct horse');
    type('Authenticator code', '123456');
    act(() => onlineManager.setOnline(false));
    await click('Make new codes');
    expect(await alertText()).toMatch(/^Kronaut couldn't confirm this change/);
    await act(async () => history.push('/second-factor'));
    expect(history.location.pathname).toBe('/second-factor');
  });
});
