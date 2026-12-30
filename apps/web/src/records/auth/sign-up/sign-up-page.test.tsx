// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../../app.tsx';

const EMAIL = 'ada@example.test';
const PASSWORD = 'correct horse battery';
const me = {
  user: { id: 'usr_1', email: EMAIL, displayName: 'ada', locale: 'en', timezone: null },
  secondFactor: {
    ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: true },
    ...{ setupUntil: '2099-01-01T00:00:00Z', passkeys: { counting: 0, stale: 0 } },
  },
  ...{ accessReviewDue: false, instanceAdmin: false, instanceAdminsConfigured: false },
  ...{ sourceUrl: 'https://example.test', workspaces: [], closedWorkspaces: [] },
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

type State = 'new' | 'no_password' | 'ready' | 'closed';

interface Server {
  readonly state?: State;
  readonly answer?: () => Response;
  readonly after?: State;
  readonly offer?: Promise<void>;
}

function refusal(code: string, status: number, details?: readonly object[]): () => Response {
  return () => Response.json({ error: { code, message: '', details } }, { status });
}

function open(path: string, { state = 'new', answer, after = state, offer }: Server = {}) {
  const sent: unknown[] = [];
  let now = state;
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      if (new URL(request.url).pathname !== '/v1/auth/sign-up') {
        if (sent.length > 0 && answer === undefined) return Response.json(me);
        return refusal('unauthenticated', 401)();
      }
      if (request.method === 'GET') {
        await offer;
        return Response.json(now === 'closed' ? { state: now } : { state: now, email: EMAIL });
      }
      sent.push(await request.json());
      now = after;
      return answer?.() ?? new Response(null, { status: 204 });
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { sent, router };
}

async function nameWorkspace(name = 'Ada Studio'): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Name your workspace'), {
    target: { value: name },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
}

async function choosePassword(password = PASSWORD, repeated = password): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Repeat the password'), { target: { value: repeated } });
  fireEvent.click(screen.getByRole('button', { name: 'Create my account' }));
}

describe('opening Kronaut', () => {
  it('greets a new person instead of asking for a password they do not have', async () => {
    const { router } = open('/');
    await screen.findByRole('heading', { name: 'Welcome to Kronaut' });
    expect(router.state.location.pathname).toBe('/sign-up');
    expect(screen.getByText(new RegExp(EMAIL))).toBeDefined();
  });

  it('shows the sign-in form with the email of someone who has an account', async () => {
    open('/', { state: 'ready' });
    expect(await screen.findByLabelText('Email')).toHaveProperty('value', EMAIL);
    expect(screen.queryByRole('link', { name: /New here/ })).toBeNull();
  });

  it('shows the empty sign-in form where nobody can sign up', async () => {
    open('/', { state: 'closed' });
    expect(await screen.findByLabelText('Email')).toHaveProperty('value', '');
    expect(screen.queryByRole('link', { name: /New here/ })).toBeNull();
  });

  it('remembers a person who has an account under another address', async () => {
    open('/');
    fireEvent.click(await screen.findByRole('link', { name: 'I already have an account' }));
    expect(await screen.findByLabelText('Email')).toHaveProperty('value', '');
    cleanup();
    open('/');
    fireEvent.click(await screen.findByRole('link', { name: 'New here? Create your account' }));
    await screen.findByRole('heading', { name: 'Welcome to Kronaut' });
  });

  it('takes the page that was opened along to the sign-in form, also without storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { router } = open('/channels?connected=abc');
    fireEvent.click(await screen.findByRole('link', { name: 'I already have an account' }));
    await screen.findByLabelText('Email');
    expect(router.state.location.search).toMatchObject({ next: '/channels?connected=abc' });
  });

  it('shows the sign-in form when the server is slow, and fills the email in later', async () => {
    let answerNow = () => {};
    const offer = new Promise<void>((resolve) => {
      answerNow = resolve;
    });
    open('/', { state: 'ready', offer });
    const email = await screen.findByLabelText('Email', {}, { timeout: 4000 });
    expect(email).toHaveProperty('value', '');
    answerNow();
    await waitFor(() => expect(email).toHaveProperty('value', EMAIL));
  });

  it.each([
    ['who signed in here before', '/', '1'],
    ['whose session ended', '/login?reason=expired', '0'],
  ])('does not make someone wait %s', async (_who, path, flag) => {
    localStorage.setItem('kronaut:has-account', flag);
    open(path, { offer: new Promise(() => {}) });
    await screen.findByLabelText('Email', {}, { timeout: 1500 });
  });

  it('keeps someone whose session ended on the sign-in form', async () => {
    open('/login?reason=expired');
    await screen.findByLabelText('Email');
  });
});

describe('making an account', () => {
  it('asks for the workspace, then the password, and goes on signed in', async () => {
    const { sent, router } = open('/sign-up');
    await nameWorkspace('  Ada Studio ');
    await choosePassword();
    await screen.findByRole('heading', { name: 'Add a second step' });
    expect(router.state.location.pathname).toBe('/second-factor');
    expect(localStorage.getItem('kronaut:has-account')).toBe('1');
    expect(sent).toEqual([
      {
        workspace: 'Ada Studio',
        password: PASSWORD,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        locale: 'en',
      },
    ]);
  });

  it('keeps the workspace name when going back', async () => {
    open('/sign-up');
    await nameWorkspace();
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Name your workspace')).toHaveProperty('value', 'Ada Studio');
  });

  it('asks only for a password when the operator made the account', async () => {
    const { sent } = open('/sign-up', { state: 'no_password' });
    await choosePassword();
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).not.toHaveProperty('workspace');
  });

  it.each([
    ['too short', 'short', 'short', 'Use at least 12 characters.'],
    ['repeated wrongly', PASSWORD, 'something else here', "The passwords don't match."],
  ])('sends no password that is %s', async (_what, password, repeated, message) => {
    const { sent } = open('/sign-up');
    await nameWorkspace();
    await choosePassword(password, repeated);
    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(sent).toEqual([]);
  });

  it('shows why the server refused the password', async () => {
    const details = [{ path: 'password', code: 'too_long' }];
    open('/sign-up', { answer: refusal('unprocessable', 422, details) });
    await nameWorkspace();
    await choosePassword();
    expect((await screen.findByRole('alert')).textContent).toBe('This password is too long.');
  });

  it('leads to the sign-in when the account was made meanwhile', async () => {
    open('/sign-up', { answer: refusal('conflict', 409), after: 'ready' });
    await nameWorkspace();
    await choosePassword();
    await screen.findByText('This address already has an account. Sign in with your password.');
    expect(screen.getByRole('link', { name: 'I already have an account' })).toBeDefined();
  });

  it('says so when sign-up was switched off meanwhile', async () => {
    open('/sign-up', { answer: refusal('forbidden', 403), after: 'closed' });
    await nameWorkspace();
    await choosePassword();
    await screen.findByText(/You can't create an account here by yourself/);
  });
});
