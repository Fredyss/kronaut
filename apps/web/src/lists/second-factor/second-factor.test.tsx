// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import type { Me } from '../../base/api/me.ts';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { clearPage } from './testing.tsx';

type Factor = Me['secondFactor'];

const NO_PASSKEYS = { passkeys: { counting: 0, stale: 0 }, setupUntil: null };
const NONE: Factor = {
  ...NO_PASSKEYS,
  ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: true },
};
const ON: Factor = {
  ...NO_PASSKEYS,
  ...{ state: 'working', totp: 'on', recoveryCodesLeft: 7, needed: false },
};
const RIGHT = { setupUntil: '2099-01-01T00:00:00Z' };
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const STARTED = {
  secret: SECRET,
  uri: `otpauth://totp/Kronaut:ada?secret=${SECRET}`,
  setup: 'kro_tps_1.seed',
};
const CODES = Array.from({ length: 10 }, (_, n) => `ABCD-EFGH-JKMN-000${n}`);
const PROOF = { password: 'correct horse', code: '123456' };

interface Sent {
  readonly path: string;
  readonly body: unknown;
}

type Replies = Readonly<Record<string, (body: unknown) => Response | Promise<Response>>>;

function failure(status: number, code: string, path?: string, detail?: string): Response {
  const details = detail === undefined ? undefined : [{ path, code: detail }];
  return Response.json({ error: { code, message: '', details } }, { status });
}

function mount(path: string, factor: Factor | null, replies: Replies = {}) {
  const sent: Sent[] = [];
  let current = factor;
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url).pathname;
      if (request.method === 'GET') {
        if (url !== '/v1/me') return failure(404, 'not_found');
        if (current === null) return failure(401, 'unauthenticated');
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          secondFactor: current,
          workspaces: [],
          closedWorkspaces: [],
        });
      }
      const text = await request.text();
      const body: unknown = text === '' ? null : JSON.parse(text);
      sent.push({ path: url.replace('/v1/auth/', ''), body });
      return (await replies[url.replace('/v1/auth/', '')]?.(body)) ?? failure(500, 'internal');
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return {
    history,
    sent,
    become: (next: Factor) => {
      current = next;
    },
  };
}

function type(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label, { selector: 'input' }), { target: { value } });
}

async function click(name: string | RegExp): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name }));
}

async function prove(submit: string): Promise<void> {
  await screen.findByLabelText('Password', { selector: 'input' });
  type('Password', PROOF.password);
  type('Authenticator code', PROOF.code);
  await click(submit);
}

warmUp(async () => {
  mount('/settings/account', NONE);
  await screen.findByRole('heading', { name: 'Account', level: 2 }, COLD);
});

beforeEach(() => localStorage.clear());
afterEach(clearPage);

describe('the setup page (AUTH-06)', () => {
  it('goes from the QR code to the recovery codes, which must be saved first', async () => {
    const { sent, history, become } = mount(
      '/second-factor?add=app',
      { ...NONE, ...RIGHT },
      {
        'totp/start': () => Response.json(STARTED),
        'totp/confirm': () => {
          become(ON);
          return Response.json({ recoveryCodes: CODES });
        },
      },
    );
    await click('Continue');
    await screen.findByRole('img', { name: 'QR code for your authenticator app' });
    expect(screen.getByText(SECRET)).toBeTruthy();
    type('Authenticator code', '123456');
    await click('Turn on');
    await screen.findByText(CODES[9] ?? '');
    expect(sent).toEqual([
      { path: 'totp/start', body: {} },
      { path: 'totp/confirm', body: { setup: STARTED.setup, code: '123456' } },
    ]);
    const done = screen.getByRole<HTMLButtonElement>('button', { name: 'Done' });
    expect(done.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    fireEvent.click(done);
    await waitFor(() => expect(history.location.pathname).toBe('/'));
  });

  it('goes back from the QR code to the choice, and forward to the same one', async () => {
    const { history } = mount(
      '/second-factor',
      { ...NONE, ...RIGHT },
      { 'totp/start': () => Response.json(STARTED) },
    );
    await click(/^Authenticator app/);
    await click('Continue');
    await screen.findByText(SECRET);
    act(() => history.back());
    expect(await screen.findByRole('button', { name: /^Authenticator app/ })).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
    act(() => history.forward());
    expect(await screen.findByText(SECRET)).toBeTruthy();
  });

  it("can't be left while the app is being stored, and then shows the codes", async () => {
    let answer: (response: Response) => void = () => undefined;
    const { history, sent } = mount(
      '/second-factor',
      { ...NONE, ...RIGHT },
      {
        'totp/start': () => Response.json(STARTED),
        'totp/confirm': () =>
          new Promise<Response>((resolve) => {
            answer = resolve;
          }),
      },
    );
    await click(/^Authenticator app/);
    await click('Continue');
    await screen.findByText(SECRET);
    type('Authenticator code', '123456');
    await click('Turn on');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('totp/confirm'));
    await act(async () => history.push('/'));
    expect(history.location.pathname).toBe('/second-factor');
    expect(screen.getByText(SECRET)).toBeTruthy();
    answer(Response.json({ recoveryCodes: CODES }));
    expect(await screen.findByText(CODES[9] ?? '')).toBeTruthy();
  });

  it('keeps the setup after a wrong code and starts again after an expired one', async () => {
    const answers = ['incorrect', 'setup_expired'];
    mount(
      '/second-factor?add=app',
      { ...NONE, ...RIGHT },
      {
        'totp/start': () => Response.json(STARTED),
        'totp/confirm': () => failure(422, 'unprocessable', 'body.code', answers.shift()),
      },
    );
    await click('Continue');
    await screen.findByText(SECRET);
    type('Authenticator code', '111111');
    await click('Turn on');
    expect((await screen.findByRole('alert')).textContent).toContain("That code didn't work");
    expect(screen.getByText(SECRET)).toBeTruthy();
    type('Authenticator code', '222222');
    await click('Turn on');
    expect(await screen.findByText('The setup has expired. Start again.')).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
  });

  it('says that the app may be on when the answer got lost, and starts again', async () => {
    mount(
      '/second-factor?add=app',
      { ...NONE, ...RIGHT },
      { 'totp/start': () => Response.json(STARTED) },
    );
    await click('Continue');
    await screen.findByText(SECRET);
    type('Authenticator code', '123456');
    await click('Turn on');
    expect(
      await screen.findByText(/^Kronaut couldn't confirm that the app was turned/),
    ).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
  });

  it('offers a link by email to a session without the right', async () => {
    const { sent } = mount('/second-factor', NONE, {
      'setup-link': () => Response.json({ mailed: true }),
    });
    await click('Email me the link');
    expect((await screen.findByText(/^We sent it/)).textContent).toContain('15 minutes');
    expect(sent.map(({ path }) => path)).toEqual(['setup-link']);
  });

  it('asks for the password and a code before it replaces an app', async () => {
    const { sent, history } = mount('/second-factor?add=app', ON, {
      'totp/start': () => failure(422, 'unprocessable', 'body.password', 'incorrect'),
    });
    await prove('Continue');
    expect((await screen.findByRole('alert')).textContent).toBe(
      'The current password or the code is incorrect.',
    );
    expect(sent).toEqual([{ path: 'totp/start', body: PROOF }]);
    await click('Cancel');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
  });

  it('needs no proof right after signing in with a recovery code', async () => {
    const { sent } = mount(
      '/second-factor?add=app',
      { ...ON, ...RIGHT },
      {
        'totp/start': () => Response.json(STARTED),
      },
    );
    expect(await screen.findByText(/^You signed in with a recovery code/)).toBeTruthy();
    await click('Continue');
    await screen.findByText(SECRET);
    expect(sent).toEqual([{ path: 'totp/start', body: {} }]);
  });
});

describe('a right that ended meanwhile (AUTH-06)', () => {
  it('leads to the form for the password and code, without calling them wrong', async () => {
    const { become } = mount(
      '/second-factor?add=app',
      { ...ON, ...RIGHT },
      {
        'totp/start': () => {
          become(ON);
          return failure(422, 'unprocessable', 'body', 'proof_needed');
        },
      },
    );
    await click('Continue');
    await screen.findByLabelText('Password', { selector: 'input' });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('a person with only stale passkeys (AUTH-07)', () => {
  it('is told how to get the right, not offered a link that is never sent', async () => {
    const stale = { ...NONE, state: 'stuck' as const, passkeys: { counting: 0, stale: 1 } };
    mount('/second-factor', stale);
    expect(await screen.findByText(/were made for another address/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Email me the link' })).toBeNull();
  });
});

describe('opening a setup link (AUTH-06)', () => {
  it('takes the token out of the address and goes on to the setup', async () => {
    const { sent, history, become } = mount('/setup-link#token=kro_sul_1', null, {
      'setup-link/open': () => {
        become({ ...NONE, ...RIGHT });
        return new Response(null, { status: 204 });
      },
    });
    await screen.findByLabelText('Password', { selector: 'input' });
    expect(history.location.hash).toBe('');
    type('Password', PROOF.password);
    await click('Continue');
    await waitFor(() => expect(history.location.pathname).toBe('/second-factor'));
    expect(sent).toEqual([
      { path: 'setup-link/open', body: { token: 'kro_sul_1', password: PROOF.password } },
    ]);
  });

  it.each([
    [
      'a wrong password',
      failure(422, 'unprocessable', 'body.password', 'incorrect'),
      'The password is incorrect.',
    ],
    [
      'a used link',
      failure(400, 'invalid_request'),
      'This link is invalid or has expired. Ask for a new one.',
    ],
  ])('explains %s', async (_case, reply, text) => {
    mount('/setup-link#token=kro_sul_1', null, { 'setup-link/open': () => reply });
    await screen.findByLabelText('Password', { selector: 'input' });
    type('Password', PROOF.password);
    await click('Continue');
    expect((await screen.findByRole('alert')).textContent).toBe(text);
  });

  it('takes a newer link opened in the same tab', async () => {
    const { sent, history } = mount('/setup-link#token=kro_sul_old', null, {
      'setup-link/open': () => failure(400, 'invalid_request'),
    });
    await screen.findByLabelText('Password', { selector: 'input' });
    act(() => history.push('/setup-link#token=kro_sul_new'));
    await waitFor(() => expect(history.location.hash).toBe(''));
    type('Password', PROOF.password);
    await click('Continue');
    await waitFor(() =>
      expect(sent).toEqual([
        { path: 'setup-link/open', body: { token: 'kro_sul_new', password: PROOF.password } },
      ]),
    );
  });

  it('says when the address has no token', async () => {
    mount('/setup-link', null);
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Open this page from the link',
    );
  });
});

describe('the account page (AUTH-06)', () => {
  it('makes new recovery codes and shows them once', async () => {
    const { sent } = mount('/settings/account', ON, {
      'recovery-codes': () => Response.json({ recoveryCodes: CODES }),
    });
    expect(await screen.findByText('7 codes left')).toBeTruthy();
    await click('Make new codes');
    await prove('Make new codes');
    await screen.findByText(CODES[0] ?? '');
    expect(sent).toEqual([{ path: 'recovery-codes', body: PROOF }]);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    expect(screen.queryByText(CODES[0] ?? '')).toBeNull();
  });

  it('removes the app', async () => {
    const { sent, become } = mount('/settings/account', ON, {
      'totp/remove': () => {
        become({ ...NONE, needed: false });
        return Response.json({ recoveryCodes: null });
      },
    });
    await click('Remove the app');
    await prove('Remove the app');
    expect(await screen.findByRole('button', { name: 'Email me the link' })).toBeTruthy();
    expect(sent).toEqual([{ path: 'totp/remove', body: PROOF }]);
  });

  it('says that the app may be gone when the answer got lost, also once its row is gone', async () => {
    const { become } = mount('/settings/account', ON, {
      'totp/remove': () => {
        become({ ...NONE, needed: false });
        return failure(500, 'internal');
      },
    });
    await click('Remove the app');
    await prove('Remove the app');
    expect(await screen.findByRole('button', { name: 'Email me the link' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/^Kronaut couldn't confirm this change/);
  });

  it.each([
    ['the app is being removed', 'Remove the app', 'totp/remove'],
    ['new codes are being made', 'Make new codes', 'recovery-codes'],
  ])("can't be left while %s, because the answer can hold codes", async (_what, name, path) => {
    const held = Promise.withResolvers<Response>();
    const { history, sent } = mount('/settings/account', ON, { [path]: () => held.promise });
    await click(name);
    await prove(name);
    await waitFor(() => expect(sent).toHaveLength(1));
    await act(async () => history.push('/'));
    expect(history.location.pathname).toBe('/settings/account');
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect((cancel as HTMLButtonElement).disabled).toBe(true);
    held.resolve(Response.json({ recoveryCodes: CODES }));
    expect(await screen.findByText(CODES[9] ?? '')).toBeTruthy();
  });

  it('says that new recovery codes may be made when their answer got lost', async () => {
    const answers = [failure(500, 'internal'), Response.json({ recoveryCodes: CODES })];
    mount('/settings/account', ON, {
      'recovery-codes': () => answers.shift() ?? failure(500, 'internal'),
    });
    await click('Make new codes');
    await prove('Make new codes');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/^Kronaut couldn't confirm this change/);
    await prove('Make new codes');
    expect(await screen.findByText(CODES[9] ?? '')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers no removal to a person who needs it', async () => {
    mount('/settings/account', { ...ON, needed: true });
    expect(await screen.findByText(/^Your role needs the second step/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove the app' })).toBeNull();
  });

  it.each([
    ['no mail is set up', Response.json({ mailed: false }), /^The email wasn't sent/],
    ['one was just sent', failure(429, 'rate_limited'), /^A link was just sent/],
  ])('explains that %s', async (_case, reply, text) => {
    mount('/settings/account', NONE, { 'setup-link': () => reply });
    await click('Email me the link');
    expect(await screen.findByText(text)).toBeTruthy();
  });
});

describe('the bar above the app (AUTH-06)', () => {
  const BAR = { name: 'Add a second step to your sign-in' };

  it('hides for a week in this browser', async () => {
    mount('/settings/account', NONE);
    await click('Hide for a week');
    expect(screen.queryByRole('complementary', BAR)).toBeNull();
    const [key = ''] = Object.keys(localStorage).filter((name) => name.includes('second-factor'));
    cleanup();
    mount('/settings/account', NONE);
    await screen.findByRole('button', { name: 'Email me the link' });
    expect(screen.queryByRole('complementary', BAR)).toBeNull();
    cleanup();
    localStorage.setItem(key, String(Date.now() - 8 * 24 * 60 * 60 * 1000));
    mount('/settings/account', NONE);
    expect(await screen.findByRole('complementary', BAR)).toBeTruthy();
  });

  it.each([
    ['has a factor', { ...ON, needed: true }, 'Make new codes'],
    ['needs none', { ...NONE, needed: false }, 'Email me the link'],
  ])('stays away from a person who %s', async (_case, factor, button) => {
    mount('/settings/account', factor);
    await screen.findByRole('button', { name: button });
    expect(screen.queryByRole('complementary', BAR)).toBeNull();
  });
});
