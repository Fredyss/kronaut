// @vitest-environment happy-dom
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  click,
  failure,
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
    const cancel = screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement;
    await waitFor(() => expect(cancel.disabled).toBe(false), { timeout: 8000 });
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
    await click('Change password');
    for (const [label, value] of [
      ['Current password', 'old password'],
      ['New password', 'a much longer secret'],
      ['Repeat new password', 'a much longer secret'],
    ] as const) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    const card = screen.getByRole('region', { name: 'Password' });
    fireEvent.click(within(card).getByRole('button', { name: 'Save' }));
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
    await waitFor(() => expect(language.disabled).toBe(false));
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
