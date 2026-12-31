// @vitest-environment happy-dom
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '../../base/locale/i18n.ts';
import { COLD } from '../../composer/compose/testing.tsx';
import {
  APP,
  alertText,
  BOTH,
  changePassword,
  click,
  failure,
  MADE,
  NONE,
  never,
  openPage,
  PHONE,
  proveByHand,
  RIGHT,
  removePhone,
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

const button = (name: string, within_: HTMLElement = document.body) =>
  within(within_).getByRole('button', { name }) as HTMLButtonElement;

describe("the browser's own passkey window (AUTH-07)", () => {
  it("isn't opened for a person who left before it was ready", async () => {
    const options = Promise.withResolvers<Response>();
    const { history, sent } = openPage('/second-factor?add=passkey', {
      ...{ factor: { ...NONE, ...RIGHT }, strict: true },
      replies: { 'passkeys/options': () => options.promise },
    });
    await click('Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/options'));
    await click('Not now');
    await waitFor(() => expect(history.location.pathname).toBe('/'), COLD);
    const page = () => screen.queryByRole('button', { name: 'Create the passkey' });
    await waitFor(() => expect(page()).toBeNull(), COLD);
    options.resolve(Response.json({ options: { challenge: 'late' } }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(startRegistration).not.toHaveBeenCalled();
  });

  it('is closed too when the form for a proof is closed', async () => {
    vi.mocked(startAuthentication).mockReturnValue(new Promise(() => undefined));
    openPage('/settings/account', { factor: BOTH, items: [PHONE] });
    await removePhone();
    await waitFor(() => expect(startAuthentication).toHaveBeenCalledOnce());
    await click('Cancel');
    await waitFor(() => expect(cancelCeremony).toHaveBeenCalledOnce());
  });

  it.each([
    ['a removal', removePhone],
    ['a new password', changePassword],
  ])("doesn't open later when there is no network, for %s", async (_what, change) => {
    const proof = () => Promise.reject(new TypeError('no network'));
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], replies: { 'passkey-proof/options': proof } },
    });
    await screen.findByRole('button', { name: 'Remove Phone' });
    act(() => onlineManager.setOnline(false));
    await change();
    expect(await alertText()).toMatch(/^Kronaut can't be reached/);
    act(() => onlineManager.setOnline(true));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(startAuthentication).not.toHaveBeenCalled();
  });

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
    await waitFor(() => expect(cancelCeremony).toHaveBeenCalledOnce(), COLD);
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

  it('goes away as soon as the person tries again', async () => {
    openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
      replies: { passkeys: () => failure(422, 'unprocessable', 'body.passkey', 'passkey_refused') },
    });
    await click('Create the passkey');
    await screen.findByRole('alert');
    vi.mocked(startRegistration).mockReturnValue(new Promise(() => undefined));
    await click('Create the passkey');
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('is followed by the new state of the account', async () => {
    let asked = 0;
    openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
      me: () => {
        asked += 1;
        return undefined;
      },
      replies: { 'passkeys/options': () => failure(422, 'unprocessable', 'body', 'proof_needed') },
    });
    await screen.findByRole('button', { name: 'Create the passkey' });
    expect(asked).toBe(1);
    await click('Create the passkey');
    await waitFor(() => expect(asked).toBe(2));
    expect(await alertText()).toMatch(/^The setup has expired/);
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
