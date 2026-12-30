// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import type { Me } from '../../base/api/me.ts';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { hostWarning, nextName } from './passkey-step.tsx';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));

type Factor = Me['secondFactor'];

const NONE: Factor = {
  ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: true, setupUntil: null },
  passkeys: { counting: 0, stale: 0 },
};
const APP: Factor = { ...NONE, state: 'working', totp: 'on', recoveryCodesLeft: 10 };
const KEY: Factor = { ...APP, totp: 'none', passkeys: { counting: 1, stale: 0 } };
const BOTH: Factor = { ...KEY, totp: 'on' };
const RIGHT = { setupUntil: '2099-01-01T00:00:00Z' };
const CODES = Array.from({ length: 10 }, (_, n) => `ABCD-EFGH-JKMN-000${n}`);
const MADE = {
  ...{ id: 'new', rawId: 'new', type: 'public-key' as const },
  response: { clientDataJSON: 'data', attestationObject: 'made', transports: ['internal'] },
};
const SIGNED = {
  ...{ id: 'key', rawId: 'key', type: 'public-key' as const },
  response: { clientDataJSON: 'data', authenticatorData: 'device', signature: 'signed' },
};
const PHONE = {
  ...{ id: 'pky_1', name: 'Phone', createdAt: '2026-12-03T10:00:00Z' },
  ...{ lastUsedAt: '2026-12-29T10:00:00Z', synced: true, state: 'counts' },
};
const OLD = { ...PHONE, id: 'pky_2', name: 'Old', lastUsedAt: null, state: 'other_host' };

type Replies = Readonly<Record<string, () => Response | Promise<Response>>>;

interface Mounted {
  readonly factor: Factor;
  readonly items?: readonly object[];
  readonly host?: string | null;
  readonly replies?: Replies;
  readonly list?: () => Response | Promise<Response>;
}

function failure(status: number, code: string, path = '', detail = ''): Response {
  const error = { code, message: '', details: [{ path, code: detail }] };
  return Response.json({ error }, { status });
}

const ASKED: Replies = {
  'passkeys/options': () => Response.json({ options: { challenge: 'new one' } }),
  'passkey-proof/options': () => Response.json({ options: { challenge: 'proof' } }),
};

function mount(path: string, { factor, items = [], host = 'k.example.test', ...rest }: Mounted) {
  const { replies, list = () => Response.json({ host, items }) } = rest;
  const sent: { readonly path: string; readonly body: unknown }[] = [];
  let current = factor;
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url).pathname.replace('/v1/auth/', '');
      if (request.method !== 'GET') {
        const text = await request.text();
        sent.push({ path: url, body: text === '' ? null : JSON.parse(text) });
        return (await { ...ASKED, ...replies }[url]?.()) ?? failure(500, 'internal');
      }
      if (url === 'passkeys') return await list();
      if (url !== '/v1/me') return failure(404, 'not_found');
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
        secondFactor: current,
        workspaces: [],
      });
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  const become = (next: Factor) => {
    current = next;
  };
  return { history, sent, become };
}

async function click(name: string | RegExp): Promise<void> {
  const button = await screen.findByRole('button', { name });
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

const alertText = async () => (await screen.findByRole('alert')).textContent;

warmUp(async () => {
  mount('/settings/account', { factor: NONE });
  await screen.findByRole('heading', { name: 'Account', level: 2 }, COLD);
  cleanup();
  mount('/second-factor', { factor: NONE });
  await screen.findByRole('button', { name: 'Email me the link' }, COLD);
});

beforeEach(() => {
  vi.stubGlobal('PublicKeyCredential', () => undefined);
  vi.mocked(startRegistration).mockResolvedValue({ ...MADE, clientExtensionResults: {} } as never);
  vi.mocked(startAuthentication).mockResolvedValue({ ...SIGNED, clientExtensionResults: {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('adding the first passkey (AUTH-07)', () => {
  it('goes from the choice to the recovery codes', async () => {
    const { sent, history, become } = mount('/second-factor', {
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

  it('asks for a new challenge after a closed window, and names a passkey that is there', async () => {
    const { sent } = mount('/second-factor?add=passkey', { factor: { ...NONE, ...RIGHT } });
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
    mount('/second-factor?add=passkey', { factor, replies: { passkeys } });
    await click('Create the passkey');
    expect(await alertText()).toMatch(text);
  });

  it('starts again when the setup has expired', async () => {
    const passkeys = () => failure(422, 'unprocessable', 'body.passkey', 'setup_expired');
    const factor = { ...NONE, ...RIGHT };
    mount('/second-factor?add=passkey', { factor, replies: { passkeys } });
    await click('Create the passkey');
    expect(await alertText()).toBe('The setup has expired. Start again.');
  });

  it.each([
    ['the browser has none', 'k.example.test', false, /^Passkey.*This browser doesn't support/],
    ['the address has no HTTPS or name', null, true, /^Passkey.*need a web address with HTTPS/],
  ])('offers only the app when %s', async (_case, host, supported, name) => {
    if (!supported) vi.unstubAllGlobals();
    mount('/second-factor?add=passkey', { factor: { ...NONE, ...RIGHT }, host });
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
    mount('/second-factor?add=passkey', { factor, host: 'example.com', items: [OLD] });
    expect((await screen.findByRole('note')).textContent).toMatch(/example\.com/);
    cleanup();
    mount('/second-factor?add=passkey', { factor, host: 'example.com', items: [PHONE] });
    expect(await screen.findByDisplayValue('Passkey 2')).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });
});

describe('adding a passkey beside another second factor (AUTH-07)', () => {
  it('asks for proof first and shows no codes', async () => {
    const passkeys = () => Response.json({ id: 'pky_1', recoveryCodes: null });
    const { sent, history } = mount('/second-factor?add=passkey', {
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
    let asked = 0;
    const options = () => Response.json({ options: { challenge: `number ${++asked}` } });
    const { history } = mount('/second-factor?add=passkey', {
      ...{ factor: KEY, items: [PHONE], replies: { passkeys, 'passkeys/options': options } },
    });
    for (const text of [/can't be reached/, /went wrong/]) {
      await click('Continue');
      await click('Create the passkey');
      expect(await alertText()).toMatch(text);
    }
    await click('Continue');
    await click('Create the passkey');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
    const used = vi.mocked(startRegistration).mock.calls.map(([{ optionsJSON }]) => optionsJSON);
    expect(used.map(({ challenge }) => challenge)).toEqual(['number 1', 'number 2', 'number 3']);
  });

  it('keeps the challenge after a closed window, so that nobody proves it twice', async () => {
    vi.mocked(startRegistration).mockRejectedValueOnce(new Error('closed'));
    const passkeys = () => Response.json({ id: 'pky_1', recoveryCodes: null });
    const { sent, history } = mount('/second-factor?add=passkey', {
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
    const { history, sent } = mount('/second-factor?add=passkey', {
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
    const { sent } = mount('/second-factor?add=passkey', {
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
    mount('/second-factor?add=passkey', { ...given, list, replies: { [path]: refuse } });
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
    mount('/second-factor', { factor, list: () => held.promise });
    const offer = await screen.findByRole('button', { name: /^Passkey/ });
    expect((offer as HTMLButtonElement).disabled).toBe(true);
    held.resolve(Response.json({ host: 'k.example.test', items: [] }));
    await waitFor(() => expect((offer as HTMLButtonElement).disabled).toBe(false));
  });

  it('starts no setup before the address is known', async () => {
    const held = Promise.withResolvers<Response>();
    const factor = { ...NONE, ...RIGHT };
    mount('/second-factor?add=passkey', { factor, list: () => held.promise });
    await screen.findByRole('heading', { name: 'Add a passkey' });
    expect(screen.queryByRole('button', { name: 'Create the passkey' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Not now' })).toBeTruthy();
    held.resolve(Response.json({ host: null, items: [] }));
    expect(await screen.findByRole('button', { name: /^Authenticator app/ })).toBeTruthy();
  });

  it('goes on after the first failure, while it asks for the list again', async () => {
    const list = vi.fn(() => failure(500, 'internal'));
    mount('/second-factor?add=passkey', { factor: { ...NONE, ...RIGHT }, list });
    await screen.findByRole('button', { name: 'Create the passkey' });
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('tells a stuck account the way back without waiting for the list', async () => {
    const factor = { ...NONE, state: 'stuck' as const, passkeys: { counting: 0, stale: 1 } };
    const never = new Promise<Response>(() => undefined);
    mount('/second-factor?add=passkey', { factor, list: () => never });
    expect(await screen.findByText(/made for another address/)).toBeTruthy();
  });

  it('gives no name twice', () => {
    expect(nextName([])).toBe('Passkey 1');
    expect(nextName([{ name: 'Phone' }])).toBe('Passkey 2');
    expect(nextName([{ name: 'Passkey 2' }])).toBe('Passkey 3');
  });

  it('points a person who came in with a recovery code to what they lost', async () => {
    const passkeys = () => Response.json({ id: 'pky_1', recoveryCodes: null });
    const { history } = mount('/second-factor?add=passkey', {
      ...{ factor: { ...APP, ...RIGHT }, replies: { passkeys } },
    });
    await click('Create the passkey');
    await screen.findByRole('heading', { name: 'Did you lose a device?' });
    await click('Go to the settings');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
  });
});

describe('the passkeys on the account page (AUTH-07)', () => {
  it('lists them with their dates, and says which one works no more', async () => {
    const factor = { ...KEY, passkeys: { counting: 1, stale: 1 } };
    mount('/settings/account', { factor, items: [PHONE, OLD] });
    await screen.findByText(
      /^Added Dec \d+, 2026.* · last used Dec \d+, 2026.* · copied by your password manager$/,
    );
    expect(screen.getByText(/^Made for another address/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Rename Old' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Old' })).toBeTruthy();
  });

  it('renames one with a passkey as proof', async () => {
    const rename = () => new Response(null, { status: 204 });
    const { sent } = mount('/settings/account', {
      ...{ factor: KEY, items: [PHONE], replies: { 'passkeys/pky_1': rename } },
    });
    await click('Rename Phone');
    fireEvent.change(await screen.findByLabelText('Name of the passkey'), {
      target: { value: 'Laptop' },
    });
    await click('Rename');
    await screen.findByText('Passkey renamed');
    expect(sent.at(-1)).toEqual({
      path: 'passkeys/pky_1',
      body: { passkey: SIGNED, name: 'Laptop' },
    });
  });

  it('shows the new recovery codes when another one stays, also once the row is gone', async () => {
    const items = [PHONE];
    const { become } = mount('/settings/account', {
      ...{ factor: BOTH, items },
      replies: {
        'passkeys/pky_1/remove': () => {
          items.length = 0;
          become(APP);
          return Response.json({ recoveryCodes: CODES });
        },
      },
    });
    await click('Remove Phone');
    expect(await screen.findByText(/^It will no longer sign you in/)).toBeTruthy();
    await click('Remove');
    await screen.findByText(CODES[0] ?? '');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    expect(await screen.findByText(/^You have no passkey yet/)).toBeTruthy();
  });

  it('keeps the last one of a person whose role needs it', async () => {
    mount('/settings/account', { factor: KEY, items: [PHONE] });
    await click('Remove Phone');
    expect(await screen.findByText(/^Your role needs a second step/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm with a passkey' })).toBeNull();
  });

  it('says that the password alone opens the account after the last one', async () => {
    mount('/settings/account', { factor: { ...KEY, needed: false }, items: [PHONE] });
    await click('Remove Phone');
    expect(await screen.findByText(/^Your password alone will open/)).toBeTruthy();
  });

  it('lets the app go while a passkey stays, and says what happens', async () => {
    mount('/settings/account', { factor: BOTH, items: [PHONE] });
    await click('Remove the app');
    expect(await screen.findByText(/^You get ten new recovery codes/)).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });

  it.each([
    ['the app beside a passkey of another address', 'Remove the app', { totp: 'on', counting: 0 }],
    ['the last passkey that works', 'Remove Phone', { totp: 'none', counting: 1 }],
  ] as const)('warns that only a recovery code is left without %s', async (_what, name, of) => {
    const passkeys = { counting: of.counting, stale: 1 };
    const factor = { ...BOTH, needed: false, totp: of.totp, passkeys };
    mount('/settings/account', { factor, items: of.counting === 1 ? [PHONE, OLD] : [OLD] });
    await click(name);
    expect((await screen.findByRole('note')).textContent).toMatch(/^After this, you get in only/);
  });

  it('says that the list could not be loaded, and offers no passkey before it is there', async () => {
    const answer = Promise.withResolvers<Response>();
    mount('/settings/account', { factor: KEY, list: () => answer.promise });
    await screen.findByText('Passkeys', { exact: true });
    expect(screen.queryByRole('link', { name: 'Add a passkey' })).toBeNull();
    answer.resolve(failure(400, 'invalid_request'));
    expect(await screen.findByRole('link', { name: 'Add a passkey' })).toBeTruthy();
    expect(await screen.findByText('Check the fields and try again.')).toBeTruthy();
  });

  it('says why none can be added on this address', async () => {
    mount('/settings/account', { factor: APP, host: null });
    expect(await screen.findByText(/^Passkeys need a web address with HTTPS/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Add a passkey' })).toBeNull();
  });
});

describe('the bar above the app (AUTH-07)', () => {
  it.each([
    [KEY, false],
    [{ ...NONE, state: 'stuck' as const, passkeys: { counting: 0, stale: 1 } }, true],
  ])('asks only a person without a working second step', async (factor, shown) => {
    mount('/settings/account', { factor });
    await screen.findByRole('heading', { name: 'Ways to sign in' });
    const bar = { name: 'Add a second step to your sign-in' };
    if (shown) expect(await screen.findByRole('complementary', bar)).toBeTruthy();
    else expect(screen.queryByRole('complementary', bar)).toBeNull();
  });
});
