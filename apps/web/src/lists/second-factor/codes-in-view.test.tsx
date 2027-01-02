// @vitest-environment happy-dom
import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  changePassword,
  click,
  failure,
  KEY,
  meIn,
  NONE,
  openPage,
  PHONE,
  proveByHand,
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
warmUp(async () => {
  openPage('/login?reason=expired', { factor: APP });
  await screen.findByLabelText('Email', {}, COLD);
});

const UNSURE = /^You were signed out while your second step was being changed/;

const EXPIRED = 'Your session has expired. Sign in again.';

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
    await removePhone();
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
    const { become, askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      me: () => (isDown ? failure(502, 'internal') : undefined),
      replies: {
        'passkeys/pky_1/remove': () => {
          isDown = true;
          return failure(502, 'internal');
        },
      },
    });
    await removePhone();
    await alertText();
    await act(async () => void askAgain());
    isDown = false;
    become(null);
    await act(askAgain);
    expect(await screen.findByText(UNSURE)).toBeTruthy();
  });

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

  it('is still the reason when the session worked before the change was made', async () => {
    const { become, askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => failure(502, 'internal') },
    });
    await removePhone();
    await alertText();
    await act(askAgain);
    become(null);
    await act(askAgain);
    expect(await screen.findByText(UNSURE)).toBeTruthy();
  });

  it.each([
    ['ends', UNSURE],
    ['works', EXPIRED],
  ])('is asked for after a minute, and the session %s', async (what, text) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], shouldAdvanceTime: true });
    // The clock runs on meanwhile, so what counts is when it was asked, not how often by a certain step.
    const asked: number[] = [];
    let changedAt = 0;
    const { become, askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], me: () => void asked.push(Date.now()) },
      replies: {
        'passkeys/pky_1/remove': () => {
          changedAt = Date.now();
          return failure(502, 'internal');
        },
      },
    });
    await removePhone();
    await alertText();
    await act(askAgain);
    if (what === 'ends') become(null);
    const before = asked.length;
    await act(() => vi.advanceTimersByTimeAsync(61_000));
    const [first = 0] = asked.slice(before);
    expect(first - changedAt).toBeGreaterThan(50_000);
    expect(first - changedAt).toBeLessThan(61_000);
    if (what === 'works') {
      await act(() => vi.advanceTimersByTimeAsync(120_000));
      expect(asked).toHaveLength(before + 1);
      become(null);
      await act(askAgain);
    }
    expect(await screen.findByText(text, undefined, { timeout: 3000 })).toBeTruthy();
    vi.useRealTimers();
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
    await removePhone();
    expect(await screen.findByText(EXPIRED)).toBeTruthy();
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

describe('another account that comes under the page (AUTH-07)', () => {
  it('waits until the codes of the person before are saved', async () => {
    let id = 'usr_1';
    const { askAgain, loadPage } = openPage('/second-factor?add=passkey', {
      ...{ factor: { ...NONE, ...RIGHT }, me: () => meIn('en', { ...NONE, ...RIGHT }, id) },
      replies: { passkeys: () => Response.json({ id: 'pky_1', recoveryCodes: CODES }) },
    });
    await click('Create the passkey');
    await screen.findByRole('heading', { name: 'Save your recovery codes' });
    id = 'usr_2';
    await act(askAgain);
    expect(screen.getByRole('heading', { name: 'Save your recovery codes' })).toBeDefined();
    expect(loadPage).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    expect(loadPage).not.toHaveBeenCalled();
    await click('Done');
    await waitFor(() => expect(loadPage).toHaveBeenCalledTimes(1));
  });

  async function othersCodes() {
    let me = async () => meIn('en', BOTH);
    const { askAgain, ...page } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], me: () => me() },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        logout: () => new Response(null, { status: 204 }),
      },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    me = async () => meIn('en', BOTH, 'usr_2');
    await act(askAgain);
    me = () => new Promise(() => undefined);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    return page;
  }

  it('loads anew after them, and does not say that a session has expired', async () => {
    const { history, loadPage } = await othersCodes();
    await click('Done');
    await waitFor(() => expect(loadPage).toHaveBeenCalledExactlyOnceWith(undefined, false));
    expect(history.location.pathname).toBe('/settings/account');
  });

  it('signs out for real while they are still there', async () => {
    const { sent, loadPage } = await othersCodes();
    await click('Ada');
    await click('Sign out');
    await waitFor(() => expect(loadPage).toHaveBeenCalledExactlyOnceWith('/login', false));
    expect(sent.at(-1)?.path).toBe('logout');
  });
});

describe('signing out (AUTH-07)', () => {
  it('waits until new codes are saved, and says why', async () => {
    const { sent, loadPage } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        logout: () => new Response(null, { status: 204 }),
      },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    await click('Ada');
    await click('Sign out');
    expect(await screen.findByText(/^Your new recovery codes aren't saved yet/)).toBeTruthy();
    expect(sent.some(({ path }) => path === 'logout')).toBe(false);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Sign out');
    await waitFor(() => expect(loadPage).toHaveBeenCalledWith('/login', false));
    expect(sent.at(-1)?.path).toBe('logout');
  });
});

describe('signing out without a network (AUTH-07)', () => {
  it('fails at once, and is never sent later', async () => {
    const { sent, history } = openPage('/settings/account', {
      ...{ factor: APP, replies: { logout: () => Promise.reject(new TypeError('no network')) } },
    });
    await click('Ada');
    act(() => onlineManager.setOnline(false));
    await click('Sign out');
    expect(await screen.findByText("Signing out didn't work. Try again.")).toBeTruthy();
    act(() => onlineManager.setOnline(true));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sent).toHaveLength(1);
    expect(history.location.pathname).toBe('/settings/account');
  });
});

describe('a change on its way (AUTH-07)', () => {
  it('makes signing out wait, with a text that fits', async () => {
    const held = Promise.withResolvers<Response>();
    const { sent } = openPage('/settings/account', {
      ...{ factor: { ...KEY, needed: false }, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => held.promise },
    });
    await removePhone();
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    await click('Ada');
    await click('Sign out');
    expect(await screen.findByText(/^Wait a moment, your change is still/)).toBeTruthy();
    expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove');
    held.resolve(Response.json({ recoveryCodes: null }));
    await screen.findByText(/^You have no passkey yet|^Passkeys$/);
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

  it('is not a new name: without a network it fails at once, and is never sent later', async () => {
    const { sent } = openPage('/settings/account', {
      ...{ factor: APP, items: [PHONE] },
      replies: { 'passkeys/pky_1': () => Promise.reject(new TypeError('no network')) },
    });
    await click('Rename Phone');
    await proveByHand();
    act(() => onlineManager.setOnline(false));
    await click('Rename');
    expect(await alertText()).toMatch(/^Kronaut can't be reached/);
    await click('Cancel');
    act(() => onlineManager.setOnline(true));
    await screen.findByRole('button', { name: 'Rename Phone' });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sent).toHaveLength(1);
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
    await removePhone();
    await waitFor(() => expect(language.disabled).toBe(true));
    held.resolve(Response.json({ recoveryCodes: CODES }));
    await screen.findByText(CODES[9] ?? '');
    expect(language.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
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
    await removePhone();
    expect(await alertText()).toMatch(/^Kronaut couldn't confirm this change/);
    await act(async () => history.push('/second-factor'));
    expect(history.location.pathname).toBe('/second-factor');
  });

  it('is not called possibly done when it was never sent, because there is no network', async () => {
    const { history, sent, become } = openPage('/settings/account', {
      factor: { ...NONE, needed: false },
      replies: { 'password/change': () => Response.json({}) },
    });
    await screen.findByRole('button', { name: 'Change password' });
    act(() => onlineManager.setOnline(false));
    const card = await changePassword();
    expect((await within(card).findByRole('alert')).textContent).toMatch(/^Kronaut can't be/);
    expect(sent).toEqual([]);
    await act(async () => history.push('/second-factor'));
    expect(history.location.pathname).toBe('/second-factor');
    act(() => onlineManager.setOnline(true));
    become(null);
  });
});
