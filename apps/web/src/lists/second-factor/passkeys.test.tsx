// @vitest-environment happy-dom
import { startRegistration } from '@simplewebauthn/browser';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { hostWarning, nextName } from './passkey-step.tsx';
import {
  APP,
  alertText,
  CODES,
  click,
  failure,
  KEY,
  MADE,
  NONE,
  OLD,
  openPage,
  PHONE,
  RIGHT,
  SIGNED,
  withPasskeyBrowser,
} from './testing.tsx';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));

withPasskeyBrowser();

const MAYBE_MADE = /^Kronaut couldn't confirm that the passkey was saved/;

function numbered(): () => Response {
  let asked = 0;
  return () => Response.json({ options: { challenge: `number ${++asked}` } });
}

const usedChallenges = () =>
  vi.mocked(startRegistration).mock.calls.map(([{ optionsJSON }]) => optionsJSON.challenge);

describe('adding the first passkey (AUTH-07)', () => {
  it('goes from the choice to the recovery codes', async () => {
    const { sent, history, become } = openPage('/second-factor', {
      factor: { ...NONE, ...RIGHT },
      replies: {
        passkeys: () => {
          become(KEY);
          return Response.json({ id: 'pky_1', recoveryCodes: CODES });
        },
      },
    });
    await click(/^Passkey \(recommended\)/);
    const name = (await screen.findByLabelText('Name of the passkey')) as HTMLInputElement;
    expect(name.value).toBe('Passkey 1');
    await click('Create the passkey');
    await screen.findByText(CODES[9] ?? '');
    expect(startRegistration).toHaveBeenCalledWith({ optionsJSON: { challenge: 'new one' } });
    expect(sent).toEqual([
      { path: 'passkeys/options', body: {} },
      { path: 'passkeys', body: { name: 'Passkey 1', passkey: MADE } },
    ]);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    await waitFor(() => expect(history.location.pathname).toBe('/'));
  });

  it('stays with its form while it is being stored, so that nobody misses the codes', async () => {
    const held = Promise.withResolvers<Response>();
    const { history, sent } = openPage('/second-factor', {
      ...{ factor: { ...NONE, ...RIGHT }, strict: true },
      replies: { passkeys: () => held.promise },
    });
    await click(/^Passkey/);
    await click('Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys'));
    await act(async () => history.back());
    const later = await screen.findByRole('button', { name: 'Not now' });
    expect((later as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: /^Authenticator app/ })).toBeNull();
    held.resolve(Response.json({ id: 'pky_1', recoveryCodes: CODES }));
    expect(await screen.findByText(CODES[9] ?? '')).toBeTruthy();
  });

  it('says that it may be there when the answer got lost and the right is over', async () => {
    const { become } = openPage('/second-factor?add=passkey', {
      factor: { ...NONE, ...RIGHT },
      replies: {
        passkeys: () => {
          become(KEY);
          return failure(502, 'internal');
        },
      },
    });
    await click('Create the passkey');
    expect(await screen.findByText(/^Confirm that it's you first/)).toBeTruthy();
    expect(await alertText()).toMatch(MAYBE_MADE);
  });

  it('asks for a new challenge after a closed window, and names a passkey that is there', async () => {
    const { sent } = openPage('/second-factor?add=passkey', { factor: { ...NONE, ...RIGHT } });
    const exists = Object.assign(new Error('there'), { name: 'InvalidStateError' });
    vi.mocked(startRegistration).mockRejectedValueOnce(new Error('closed'));
    vi.mocked(startRegistration).mockRejectedValueOnce(exists);
    await click('Create the passkey');
    expect(await alertText()).toBe("The passkey wasn't created. Try again.");
    await click('Create the passkey');
    await screen.findByText('This device already has a passkey for your account.');
    expect(sent.map(({ path }) => path)).toEqual(['passkeys/options', 'passkeys/options']);
  });

  it.each([
    ['passkey_unsupported', /doesn't accept/],
    ['passkey_refused', /can't be added/],
  ])('explains %s', async (code, text) => {
    const passkeys = () => failure(422, 'unprocessable', 'body.passkey', code);
    const factor = { ...NONE, ...RIGHT };
    openPage('/second-factor?add=passkey', { factor, replies: { passkeys } });
    await click('Create the passkey');
    expect(await alertText()).toMatch(text);
  });

  it('starts again when the setup has expired', async () => {
    const passkeys = () => failure(422, 'unprocessable', 'body.passkey', 'setup_expired');
    const factor = { ...NONE, ...RIGHT };
    openPage('/second-factor?add=passkey', { factor, replies: { passkeys } });
    await click('Create the passkey');
    expect(await alertText()).toBe('The setup has expired. Start again.');
  });

  it.each([
    ['the browser has none', 'k.example.test', false, /^Passkey.*This browser doesn't support/],
    ['the address has no HTTPS or name', null, true, /^Passkey.*need a web address with HTTPS/],
  ])('offers only the app when %s', async (_case, host, supported, name) => {
    if (!supported) vi.unstubAllGlobals();
    openPage('/second-factor?add=passkey', { factor: { ...NONE, ...RIGHT }, host });
    const offer = (await screen.findByRole('button', { name })) as HTMLButtonElement;
    expect(offer.disabled).toBe(true);
    await click(/^Authenticator app/);
    expect(await screen.findByText(/^Kronaut will ask for a code from an app/)).toBeTruthy();
  });

  it.each([
    ['example.com', /^This Kronaut runs right on example\.com.*app\.example\.com/],
    ['app.example.com', /^Passkeys work only.*If app\.example\.com is your whole domain/],
    ['a.b.example.com', null],
    ['localhost', null],
    [null, null],
  ])('warns before the first one on %s', (host, text) => {
    const warning = hostWarning(host);
    if (text === null) expect(warning).toBeNull();
    else expect(warning).toMatch(text);
  });

  it('shows that warning only while no passkey counts', async () => {
    const factor = { ...NONE, ...RIGHT };
    openPage('/second-factor?add=passkey', { factor, host: 'example.com', items: [OLD] });
    expect((await screen.findByRole('note')).textContent).toMatch(/example\.com/);
    cleanup();
    openPage('/second-factor?add=passkey', { factor, host: 'example.com', items: [PHONE] });
    expect(await screen.findByDisplayValue('Passkey 2')).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });
});

describe('adding a passkey beside another second factor (AUTH-07)', () => {
  it('asks for proof first and shows no codes', async () => {
    const passkeys = () => Response.json({ id: 'pky_1', recoveryCodes: null });
    const { sent, history } = openPage('/second-factor?add=passkey', {
      ...{ factor: APP, replies: { passkeys } },
    });
    fireEvent.change(await screen.findByLabelText('Password'), { target: { value: 'secret' } });
    fireEvent.change(screen.getByLabelText('Authenticator code'), { target: { value: '123456' } });
    await click('Continue');
    await click('Create the passkey');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
    expect(sent.map(({ path }) => path)).toEqual(['passkeys/options', 'passkeys']);
    expect(sent[0]?.body).toEqual({ password: 'secret', code: '123456' });
  });

  it('starts again with a new challenge when the answer may have got lost', async () => {
    const answers: (() => Response)[] = [
      () => {
        throw new TypeError('gone');
      },
      () => failure(502, 'internal'),
      () => Response.json({ id: 'pky_1', recoveryCodes: null }),
    ];
    const passkeys = () => (answers.shift() as () => Response)();
    const { history } = openPage('/second-factor?add=passkey', {
      ...{ factor: KEY, items: [PHONE], replies: { passkeys, 'passkeys/options': numbered() } },
    });
    for (let round = 0; round < 2; round++) {
      await click('Continue');
      await click('Create the passkey');
      expect(await alertText()).toMatch(MAYBE_MADE);
    }
    await click('Continue');
    await click('Create the passkey');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
    expect(usedChallenges()).toEqual(['number 1', 'number 2', 'number 3']);
  });

  it('starts again also when the person went back and forward meanwhile', async () => {
    const held = Promise.withResolvers<Response>();
    const { history } = openPage('/second-factor', {
      ...{ factor: KEY, items: [PHONE] },
      replies: { passkeys: () => held.promise, 'passkeys/options': numbered() },
    });
    await click(/^Passkey/);
    await click('Continue');
    await click('Create the passkey');
    await waitFor(() => expect(usedChallenges()).toHaveLength(1));
    act(() => history.back());
    act(() => history.forward());
    await act(async () => held.resolve(failure(502, 'internal')));
    expect(await alertText()).toMatch(MAYBE_MADE);
    await click('Continue');
    await click('Create the passkey');
    await waitFor(() => expect(usedChallenges()).toEqual(['number 1', 'number 2']));
  });

  it('goes back from the name to the choice, and forward to the same one', async () => {
    const { history } = openPage('/second-factor', { factor: KEY, items: [PHONE] });
    await click(/^Passkey/);
    await click('Continue');
    await screen.findByLabelText('Name of the passkey');
    act(() => history.back());
    expect(await screen.findByRole('button', { name: /^Authenticator app/ })).toBeTruthy();
    expect(screen.queryByLabelText('Name of the passkey')).toBeNull();
    act(() => history.forward());
    expect(await screen.findByLabelText('Name of the passkey')).toBeTruthy();
  });

  it('keeps the challenge after a closed window, so that nobody proves it twice', async () => {
    vi.mocked(startRegistration).mockRejectedValueOnce(new Error('closed'));
    const passkeys = () => Response.json({ id: 'pky_1', recoveryCodes: null });
    const { sent, history } = openPage('/second-factor?add=passkey', {
      ...{ factor: KEY, items: [PHONE], replies: { passkeys } },
    });
    await click('Continue');
    await click('Create the passkey');
    expect(await alertText()).toBe("The passkey wasn't created. Try again.");
    await click('Create the passkey');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
    expect(sent.filter(({ path }) => path === 'passkeys/options')).toHaveLength(1);
  });

  it("can't be left while the passkey is being stored, and never pulls a person back", async () => {
    const held = Promise.withResolvers<Response>();
    const { history, sent } = openPage('/second-factor?add=passkey', {
      ...{ factor: KEY, items: [PHONE], replies: { passkeys: () => held.promise } },
    });
    await click('Continue');
    await click('Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys'));
    const later = screen.getByRole('button', { name: 'Not now' });
    expect((later as HTMLButtonElement).disabled).toBe(true);
    act(() => history.push('/'));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull());
    await act(async () => held.resolve(Response.json({ id: 'pky_1', recoveryCodes: null })));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(history.location.pathname).toBe('/');
  });

  it('takes a passkey as proof, and says when there are ten', async () => {
    const options = () => failure(409, 'conflict', 'body', 'passkey_limit');
    const { sent } = openPage('/second-factor?add=passkey', {
      ...{ factor: KEY, items: [PHONE], replies: { 'passkeys/options': options } },
    });
    await click('Continue');
    expect(await alertText()).toBe('You already have ten passkeys. Remove one first.');
    expect(sent.at(-1)).toEqual({ path: 'passkeys/options', body: { passkey: SIGNED } });
  });

  it.each([
    ['with proof', { factor: APP }, 'Continue', 'passkeys/options'],
    ['on the right', { factor: { ...NONE, ...RIGHT } }, 'Create the passkey', 'passkeys/options'],
  ])('tells an address without passkeys from the limit, %s', async (_how, given, button, path) => {
    const refuse = () => failure(409, 'conflict', 'body', 'passkey_no_host');
    const list = () => failure(400, 'invalid_request');
    openPage('/second-factor?add=passkey', { ...given, list, replies: { [path]: refuse } });
    if (given.factor === APP) {
      fireEvent.change(await screen.findByLabelText('Password'), { target: { value: 'secret' } });
      fireEvent.change(screen.getByLabelText('Authenticator code'), {
        target: { value: '123456' },
      });
    }
    await click(button);
    expect(await alertText()).toMatch(/^Passkeys need a web address with HTTPS/);
  });

  it('waits for the address before it offers a passkey', async () => {
    const held = Promise.withResolvers<Response>();
    const factor = { ...NONE, ...RIGHT };
    openPage('/second-factor', { factor, list: () => held.promise });
    const offer = await screen.findByRole('button', { name: /^Passkey/ });
    expect((offer as HTMLButtonElement).disabled).toBe(true);
    held.resolve(Response.json({ host: 'k.example.test', items: [] }));
    await waitFor(() => expect((offer as HTMLButtonElement).disabled).toBe(false));
  });

  it('starts no setup before the address is known', async () => {
    const held = Promise.withResolvers<Response>();
    const factor = { ...NONE, ...RIGHT };
    openPage('/second-factor?add=passkey', { factor, list: () => held.promise });
    await screen.findByRole('heading', { name: 'Add a passkey' });
    expect(screen.queryByRole('button', { name: 'Create the passkey' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Not now' })).toBeTruthy();
    held.resolve(Response.json({ host: null, items: [] }));
    expect(await screen.findByRole('button', { name: /^Authenticator app/ })).toBeTruthy();
  });

  it('goes on after the first failure, while it asks for the list again', async () => {
    const list = vi.fn(() => failure(500, 'internal'));
    openPage('/second-factor?add=passkey', { factor: { ...NONE, ...RIGHT }, list });
    await screen.findByRole('button', { name: 'Create the passkey' });
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('tells a stuck account the way back without waiting for the list', async () => {
    const factor = { ...NONE, state: 'stuck' as const, passkeys: { counting: 0, stale: 1 } };
    const never = new Promise<Response>(() => undefined);
    openPage('/second-factor?add=passkey', { factor, list: () => never });
    expect(await screen.findByText(/made for another address/)).toBeTruthy();
  });

  it('gives no name twice', () => {
    expect(nextName([])).toBe('Passkey 1');
    expect(nextName([{ name: 'Phone' }])).toBe('Passkey 2');
    expect(nextName([{ name: 'Passkey 2' }])).toBe('Passkey 3');
  });

  it('points a person who came in with a recovery code to what they lost', async () => {
    const passkeys = () => Response.json({ id: 'pky_1', recoveryCodes: null });
    const { history } = openPage('/second-factor?add=passkey', {
      ...{ factor: { ...APP, ...RIGHT }, replies: { passkeys } },
    });
    await click('Create the passkey');
    await screen.findByRole('heading', { name: 'Did you lose a device?' });
    await click('Go to the settings');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
  });
});
