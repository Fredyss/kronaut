// @vitest-environment happy-dom
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '../../base/locale/i18n.ts';
import { COLD } from '../../composer/compose/testing.tsx';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  changePassword,
  click,
  failure,
  KEY,
  MADE,
  meIn,
  NONE,
  openPage,
  PHONE,
  proveByHand,
  RIGHT,
  SIGNED,
  withPasskeyBrowser,
} from './testing.tsx';

const { cancelCeremony } = vi.hoisted(() => ({ cancelCeremony: vi.fn() }));

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
  WebAuthnAbortService: { cancelCeremony },
}));

withPasskeyBrowser();
beforeEach(() => loadLocale('sk'));

const EXPIRED = 'Your session has expired. Sign in again.';
const UNSURE = /^You were signed out while your second step was being changed/;
const NEW_CODES = CODES.map((code) => code.replace('ABCD', 'WXYZ'));
const never = () => new Promise<never>(() => undefined);
const button = (name: string, within_: HTMLElement = document.body) =>
  within(within_).getByRole('button', { name }) as HTMLButtonElement;

async function removePhone(): Promise<void> {
  await click('Remove Phone');
  await click('Remove');
}

describe('a session that ends (AUTH-07)', () => {
  it('leaves unsaved codes on the screen, and asks to sign in after they are saved', async () => {
    const { history, become, askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }) },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    become(null);
    await act(askAgain);
    expect(history.location.pathname).toBe('/settings/account');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await act(askAgain);
    expect(screen.getByText(CODES[9] ?? '')).toBeTruthy();
    await click('Done');
    expect(await screen.findByText(EXPIRED, undefined, { timeout: 3000 })).toBeTruthy();
  });

  it('is asked again after a change, because the answer can bring a new cookie', async () => {
    const held = Promise.withResolvers<Response>();
    const { history, sent, become, askAgain } = openPage('/second-factor?add=passkey', {
      ...{ factor: { ...NONE, ...RIGHT }, replies: { passkeys: () => held.promise } },
    });
    await click('Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys'));
    become(null);
    await act(askAgain);
    expect(history.location.pathname).toBe('/second-factor');
    become(KEY);
    held.resolve(Response.json({ id: 'pky_1', recoveryCodes: CODES }));
    await screen.findByText(CODES[9] ?? '');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    await screen.findByRole('button', { name: 'Ada' });
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(history.location.pathname).toBe('/');
  });

  it('lets the person sign out with saved codes on the screen', async () => {
    const { history, become } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        logout: () => failure(401, 'unauthenticated'),
      },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    become(null);
    await click('Ada');
    await click('Sign out');
    await waitFor(() => expect(history.location.pathname).toBe('/login'), { timeout: 3000 });
  });

  it('is explained also after a reload in the middle of a change', async () => {
    const { sent } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], replies: { 'passkeys/pky_1/remove': never } },
    });
    await removePhone();
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    cleanup();
    openPage('/settings/account', {
      ...{ factor: APP, me: () => failure(401, 'unauthenticated') },
    });
    expect(await screen.findByText(UNSURE)).toBeTruthy();
  });

  it.each([
    ['a removal', '/settings/account', BOTH, removePhone],
    [
      'a first passkey',
      '/second-factor?add=passkey',
      { ...NONE, ...RIGHT },
      () => click('Create the passkey'),
    ],
    ['a new password', '/settings/account', { ...NONE, needed: false }, changePassword],
  ])('is not claimed when only this request was refused, for %s', async (...given) => {
    const [, path, factor, change] = given;
    const refuse = async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return failure(401, 'unauthenticated');
    };
    const { history } = openPage(path, {
      ...{ factor, items: [PHONE] },
      replies: {
        ...{ 'passkeys/pky_1/remove': refuse, 'password/change': refuse, passkeys: refuse },
      },
    });
    await change();
    expect(await screen.findByText("That didn't go through. Try again.")).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(history.location.pathname).toBe(path.replace(/\?.*/, ''));
  });
});

describe('a second change in the same tab (AUTH-07)', () => {
  it("can't start before the answer to the first is there", async () => {
    openPage('/settings/account', {
      ...{ factor: { ...APP, needed: false }, items: [PHONE] },
      replies: { 'recovery-codes': never },
    });
    await click('Make new codes');
    await proveByHand();
    await click('Remove Phone');
    const forms = screen.getAllByRole('button', { name: 'Cancel' }).map((one) => {
      const form = one.closest('form');
      if (form === null) throw new Error('no form');
      return form;
    });
    expect(forms).toHaveLength(2);
    for (const form of forms) {
      const inputs = form.querySelectorAll('input');
      for (const input of inputs) fireEvent.change(input, { target: { value: '123456' } });
    }
    expect(button('Remove').disabled).toBe(false);
    await click('Make new codes');
    await waitFor(() => expect(button('Remove').disabled).toBe(true));
    await changePassword();
    const filled = screen.getByRole('region', { name: 'Password' }).querySelectorAll('input');
    expect(filled).toHaveLength(4);
    for (const input of filled) {
      if (input.value === '') fireEvent.change(input, { target: { value: '123456' } });
    }
    const save = within(screen.getByRole('region', { name: 'Password' }));
    expect(save.getByRole<HTMLButtonElement>('button', { name: 'Save' }).disabled).toBe(true);
  });

  it('waits its turn when its passkey was asked for already, and its codes need saving again', async () => {
    const first = Promise.withResolvers<Response>();
    const second = Promise.withResolvers<Response>();
    const device = Promise.withResolvers<never>();
    const { sent } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE, { ...PHONE, id: 'pky_3', name: 'Laptop' }] },
      replies: {
        'passkeys/pky_1/remove': () => first.promise,
        'passkeys/pky_3/remove': () => second.promise,
      },
    });
    vi.mocked(startAuthentication).mockReturnValueOnce(device.promise);
    await click('Remove Laptop');
    await click('Remove');
    await waitFor(() => expect(startAuthentication).toHaveBeenCalledOnce());
    await click('Remove Phone');
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0] as HTMLElement);
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    await act(async () => device.resolve({ ...SIGNED, clientExtensionResults: {} } as never));
    expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove');
    first.resolve(Response.json({ recoveryCodes: CODES }));
    await screen.findByText(CODES[9] ?? '');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_3/remove'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    second.resolve(Response.json({ recoveryCodes: NEW_CODES }));
    await screen.findByText(NEW_CODES[9] ?? '');
    const saved = screen.getByRole('checkbox', { name: 'I saved them' }) as HTMLInputElement;
    expect(saved.checked).toBe(false);
  });

  it('keeps its form beside unsaved codes, so that its lost answer is said', async () => {
    const held = Promise.withResolvers<Response>();
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        'password/change': () => held.promise,
      },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    const card = await changePassword();
    await waitFor(() => expect(button('Cancel', card).disabled).toBe(true));
    await click('Ada');
    await click('Sign out');
    expect(await screen.findByText(/^Your new recovery codes aren't saved yet/)).toBeTruthy();
    held.resolve(failure(502, 'internal'));
    expect(await within(card).findByText(/^Kronaut couldn't confirm the change/)).toBeTruthy();
  });
});

describe('the text about a lost answer (AUTH-07)', () => {
  const lost = () => failure(502, 'internal');

  it.each([
    ['a removal', '/settings/account', BOTH, removePhone, /^Kronaut couldn't confirm this/],
    [
      'a first passkey',
      '/second-factor?add=passkey',
      { ...NONE, ...RIGHT },
      () => click('Create the passkey'),
      /^Kronaut couldn't confirm that the passkey/,
    ],
    [
      'a new password',
      '/settings/account',
      { ...NONE, needed: false },
      changePassword,
      /^Kronaut couldn't confirm the change/,
    ],
  ])('stays when a language from another tab arrives, after %s', async (...given) => {
    const [, path, factor, change, text] = given;
    let isSlovak = false;
    const answer = () => {
      isSlovak = true;
      return lost();
    };
    const { askAgain } = openPage(path, {
      ...{ factor, items: [PHONE], me: () => (isSlovak ? meIn('sk', factor) : undefined) },
      replies: {
        ...{ 'passkeys/pky_1/remove': answer, 'password/change': answer, passkeys: answer },
      },
    });
    await change();
    expect(await screen.findByText(text)).toBeTruthy();
    await act(askAgain);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('gives way to a language that the person picks here', async () => {
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], replies: { 'passkeys/pky_1/remove': lost } },
    });
    await removePhone();
    await screen.findByText(/^Kronaut couldn't confirm this/);
    const language = (await screen.findByLabelText('Language')) as HTMLSelectElement;
    await waitFor(() => expect(language.disabled).toBe(false));
    fireEvent.change(language, { target: { value: 'sk' } });
    expect(await screen.findByRole('heading', { name: 'Účet', level: 2 })).toBeTruthy();
  });
});

describe("the browser's own passkey window (AUTH-07)", () => {
  it('holds nobody: leaving closes it, and nothing is sent afterwards', async () => {
    const device = Promise.withResolvers<never>();
    vi.mocked(startRegistration).mockReturnValue(device.promise);
    const { history, sent } = openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
    });
    await click('Create the passkey');
    await waitFor(() => expect(startRegistration).toHaveBeenCalledOnce());
    expect(cancelCeremony).not.toHaveBeenCalled();
    await click('Not now');
    await waitFor(() => expect(history.location.pathname).toBe('/'), COLD);
    await waitFor(() => expect(cancelCeremony).toHaveBeenCalledOnce());
    await act(async () => device.resolve({ ...MADE, clientExtensionResults: {} } as never));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sent.map(({ path }) => path)).toEqual(['passkeys/options']);
  });

  it('is left alone when it is not open', async () => {
    await import('../../records/auth/passkey-browser.ts');
    const { history } = openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
    });
    await screen.findByRole('button', { name: 'Create the passkey' });
    await click('Not now');
    await waitFor(() => expect(history.location.pathname).toBe('/'), COLD);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(cancelCeremony).not.toHaveBeenCalled();
  });
});

describe('a failure while the account loads slowly (AUTH-07)', () => {
  it('is said at once after the window for a proof was closed', async () => {
    vi.mocked(startAuthentication).mockRejectedValue(new Error('closed'));
    let isSlow = false;
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], me: () => (isSlow ? never() : undefined) },
      replies: {
        'passkey-proof/options': () => {
          isSlow = true;
          return Response.json({ options: { challenge: 'proof' } });
        },
      },
    });
    await removePhone();
    expect(await alertText()).toMatch(/passkey/);
  });

  it('is said at once after the passkey window was closed', async () => {
    vi.mocked(startRegistration).mockRejectedValue(new Error('closed'));
    let isSlow = false;
    openPage('/second-factor?add=passkey', {
      ...{ factor: { ...NONE, ...RIGHT }, me: () => (isSlow ? never() : undefined) },
      replies: {
        'passkeys/options': () => {
          isSlow = true;
          return Response.json({ options: { challenge: 'new one' } });
        },
      },
    });
    await click('Create the passkey');
    expect(await alertText()).toMatch(/^The passkey wasn't created/);
    expect(button('Not now').disabled).toBe(false);
  });

  it.each([
    ['a change', 'Make new codes', 'Make new codes', 'recovery-codes'],
    ['a new name', 'Rename Phone', 'Rename', 'passkeys/pky_1'],
  ])('is said at once for %s with a wrong code', async (_what, open, submit, path) => {
    let isSlow = false;
    openPage('/settings/account', {
      ...{ factor: APP, items: [PHONE], me: () => (isSlow ? never() : undefined) },
      replies: {
        [path]: () => {
          isSlow = true;
          return failure(422, 'unprocessable', 'body.code', 'incorrect');
        },
      },
    });
    await click(open);
    await proveByHand();
    await click(submit);
    expect(await alertText()).toMatch(/incorrect/);
    expect(button(submit).disabled).toBe(false);
  });
});
