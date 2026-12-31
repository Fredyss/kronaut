// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { ME_KEY } from '../../../base/api/me.ts';

const EMAIL = 'ada@example.test';
const PASSWORD = 'correct horse battery';
const OTHER = 'eve@example.test';
const NOW_OTHER = `You are here as ${OTHER} now, so nothing was saved.`;
const NAME_PROBLEM = 'Use a name with 1 to 120 characters.';
const me = {
  user: { id: 'usr_1', email: EMAIL, displayName: 'ada', locale: 'en', timezone: null },
  secondFactor: {
    ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: true },
    ...{ setupUntil: '2099-01-01T00:00:00Z', passkeys: { counting: 0, stale: 0 } },
  },
  ...{ accessReviewDue: false, instanceAdmin: false, instanceAdminsConfigured: false },
  ...{ sourceUrl: 'https://example.test', workspaces: [], closedWorkspaces: [] },
};

// happy-dom's localStorage keeps the first method it sees, so spies need a fresh Storage.
beforeEach(() => {
  vi.stubGlobal('localStorage', new Storage());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type State = 'new' | 'no_password' | 'ready' | 'closed';

interface Server {
  readonly state?: State;
  readonly answer?: () => Response;
  readonly after?: State | readonly State[];
  readonly offer?: Promise<void>;
  readonly signedIn?: Promise<void>;
  readonly saved?: Promise<void>;
  readonly emailAfter?: string;
}

function offered(state: State, email: string): Response {
  return Response.json(state === 'closed' ? { state } : { state, email });
}

type Opened = ReturnType<typeof open>;

function refusal(code: string, status: number, details?: readonly object[]): () => Response {
  return () => Response.json({ error: { code, message: '', details } }, { status });
}

function open(path: string, server: Server = {}) {
  const { state = 'new', answer, after = [], offer, signedIn, saved } = server;
  const { emailAfter = EMAIL } = server;
  const sent: unknown[] = [];
  let now = state;
  const states = [after].flat();
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      if (new URL(request.url).pathname !== '/v1/auth/sign-up') {
        if (sent.length > 0 && answer === undefined) {
          await signedIn;
          return Response.json(me);
        }
        return refusal('unauthenticated', 401)();
      }
      if (request.method === 'GET') {
        await offer;
        return offered(now, sent.length === 0 ? EMAIL : emailAfter);
      }
      sent.push(await request.json());
      await saved;
      now = states.shift() ?? now;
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

async function choosePassword(
  password = PASSWORD,
  repeated = password,
  button = 'Create my account',
): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Repeat the password'), { target: { value: repeated } });
  fireEvent.click(screen.getByRole('button', { name: button }));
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

  it('lets someone sign in whose address has an accent, which browsers refuse as an email', async () => {
    open('/', { state: 'ready' });
    const field = (await screen.findByLabelText('Email')) as HTMLInputElement;
    expect(field.type).toBe('text');
    fireEvent.change(field, { target: { value: 'ján@example.test' } });
    expect(field.checkValidity()).toBe(true);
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
    fireEvent.click(await screen.findByRole('link', { name: 'New here? Set up your account' }));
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

describe('a browser that has worked with an account', () => {
  it.each(['/', '/second-factor'])(
    'is not greeted as new after %s opened signed in',
    async (path) => {
      const client = createApiClient({
        baseUrl: 'http://kronaut.test',
        fetch: async () => Response.json(me),
      });
      const { router } = createApp(client, createMemoryHistory({ initialEntries: [path] }));
      await router.load();
      cleanup();
      open('/');
      await screen.findByLabelText('Email');
    },
  );
});

describe('making an account', () => {
  it('asks for the workspace, then the password, and goes on signed in', async () => {
    const { sent, router } = open('/sign-up');
    await nameWorkspace('  Ada Studio ');
    await choosePassword();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(screen.getByText(/^You can protect it better now/)).toBeDefined();
    expect(router.state.location.pathname).toBe('/second-factor');
    expect(localStorage.getItem('kronaut:has-account')).toBe('1');
    expect(sent).toEqual([
      {
        email: EMAIL,
        workspace: 'Ada Studio',
        password: PASSWORD,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        locale: 'en',
      },
    ]);
  });

  it.each([
    ['the button', () => fireEvent.click(screen.getByRole('button', { name: 'Back' }))],
    ['the browser', ({ router }: Opened) => router.history.back()],
  ])('goes back to the workspace name with %s', async (_what, goBack) => {
    const opened = open('/sign-up?next=%2Fchannels');
    await nameWorkspace();
    const password = await screen.findByLabelText('Password');
    await waitFor(() => expect(document.activeElement).toBe(password));
    goBack(opened);
    const name = await screen.findByLabelText('Name your workspace');
    expect(name).toHaveProperty('value', 'Ada Studio');
    await waitFor(() => expect(document.activeElement).toBe(name));
    expect(opened.router.state.location.search).toEqual({ next: '/channels' });
  });

  it('does not come back to these steps once the person is in', async () => {
    const { router } = open('/sign-up');
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    router.history.back();
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  async function openReady(initial: 'none' | 'working', offer?: Promise<void>) {
    let state = initial;
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async (input) => {
        if ((input as Request).url.endsWith('/sign-up')) await offer;
        return Response.json({ ...me, secondFactor: { ...me.secondFactor, state } });
      },
    });
    const { router, queryClient } = createApp(client, createMemoryHistory());
    render(<App router={router} queryClient={queryClient} client={client} />);
    await router.navigate({ to: '/second-factor', state: { hasSignedUp: true } });
    const protect = async () => {
      state = 'working';
      await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
    };
    return { router, protect };
  }

  it.each([
    ['new', 'Creating your account…'],
    ['no_password', 'Save and continue'],
  ] as const)(
    'keeps the password step until the next page is there, for %s',
    async (state, button) => {
      const late = Promise.withResolvers<void>();
      const { router, sent } = open('/', { state, after: 'ready', signedIn: late.promise });
      if (state === 'new') await nameWorkspace();
      await choosePassword(PASSWORD, PASSWORD, state === 'new' ? 'Create my account' : button);
      await waitFor(() => expect(router.state.location.pathname).toBe('/second-factor'));
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(screen.queryByLabelText('Name your workspace')).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByLabelText('Password')).toHaveProperty('value', PASSWORD);
      const waiting = [button, ...(state === 'new' ? ['Back'] : [])];
      for (const name of waiting) {
        expect(screen.getByRole('button', { name })).toHaveProperty('disabled', true);
      }
      late.resolve();
      await screen.findByRole('heading', { name: 'Your account is ready' });
      expect(sent).toHaveLength(1);
    },
  );

  it('does not ask again when the person goes back before the next page is there', async () => {
    const late = Promise.withResolvers<void>();
    const { router, sent } = open('/', { after: 'ready', signedIn: late.promise });
    await nameWorkspace();
    await choosePassword();
    await waitFor(() => expect(router.state.location.pathname).toBe('/second-factor'));
    act(() => router.history.back());
    await screen.findByText('Loading…');
    expect(screen.queryByLabelText('Name your workspace')).toBeNull();
    late.resolve();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(sent).toHaveLength(1);
  });

  async function leaveWhileSaving(answer?: () => Response) {
    const late = Promise.withResolvers<void>();
    const opened = open('/', { saved: late.promise, ...(answer === undefined ? {} : { answer }) });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Creating your account…' });
    act(() => opened.router.history.back());
    await screen.findByText('Loading…');
    return { ...opened, late };
  }

  it('shows the same attempt when going back and forward while the account is being made', async () => {
    const { router, sent, late } = await leaveWhileSaving();
    expect(screen.queryByLabelText('Name your workspace')).toBeNull();
    act(() => router.history.forward());
    const button = await screen.findByRole('button', { name: 'Creating your account…' });
    expect(button.hasAttribute('disabled')).toBe(true);
    late.resolve();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(sent).toHaveLength(1);
  });

  it('stays on the first step when the name is refused after going back', async () => {
    const answer = refusal('validation_failed', 400, [{ path: 'workspace', code: 'too_big' }]);
    const { router, late } = await leaveWhileSaving(answer);
    late.resolve();
    expect((await screen.findByRole('alert')).textContent).toBe(NAME_PROBLEM);
    expect(document.activeElement).toBe(screen.getByLabelText('Name your workspace'));
    expect(router.state.location.pathname).toBe('/sign-up');
    await nameWorkspace('Ada');
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says on the first step why an attempt failed after going back, once', async () => {
    const { late } = await leaveWhileSaving(refusal('internal', 500));
    late.resolve();
    await screen.findByRole('alert');
    expect(document.activeElement).toBe(screen.getByLabelText('Name your workspace'));
    await nameWorkspace();
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not repeat on the password step what the first step said after going back', async () => {
    const { router, late } = await leaveWhileSaving(refusal('internal', 500));
    late.resolve();
    await screen.findByRole('alert');
    act(() => router.history.forward());
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows no problem of the attempt before when only the password is missing now', async () => {
    open('/', { answer: refusal('conflict', 409), after: 'no_password' });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Save and continue' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not repeat a problem already read after going back in the browser', async () => {
    const { router } = open('/', { answer: refusal('internal', 500) });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('alert');
    act(() => router.history.back());
    await screen.findByLabelText('Name your workspace');
    expect(screen.queryByRole('alert')).toBeNull();
    await nameWorkspace();
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks for a name when the account that only needed a password is gone', async () => {
    const details = [{ path: 'workspace', code: 'name_invalid' }];
    const answer = refusal('unprocessable', 422, details);
    open('/', { state: 'no_password', after: 'new', answer });
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
    const field = await screen.findByLabelText('Name your workspace');
    expect(screen.getByRole('alert').textContent).toBe(NAME_PROBLEM);
    expect(document.activeElement).toBe(field);
  });

  it('asks for a name when that account was made and is gone after the person named a workspace', async () => {
    const refusals = [
      refusal('conflict', 409),
      refusal('unprocessable', 422, [{ path: 'workspace', code: 'name_invalid' }]),
    ];
    const answer = () => (refusals.shift() ?? refusal('internal', 500))();
    open('/', { answer, after: ['no_password', 'new'] });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Save and continue' });
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
    const field = await screen.findByLabelText('Name your workspace');
    expect(screen.getByRole('alert').textContent).toBe(NAME_PROBLEM);
    expect(document.activeElement).toBe(field);
  });

  it('keeps saying why when the server still asks only for a password', async () => {
    const details = [{ path: 'workspace', code: 'name_invalid' }];
    open('/', { state: 'no_password', answer: refusal('unprocessable', 422, details) });
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
    await screen.findByRole('alert');
  });

  it.each(['/sign-up/', '/Sign-Up'])(
    'goes back to the first step when opened as %s',
    async (path) => {
      open(path);
      await nameWorkspace();
      fireEvent.click(await screen.findByRole('button', { name: 'Back' }));
      await screen.findByLabelText('Name your workspace');
    },
  );

  it('says so when the next page fails to load, and offers to load it again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => undefined);
    const failed = Promise.reject(new Error('no network'));
    failed.catch(() => undefined);
    open('/', { signedIn: failed });
    await nameWorkspace();
    await choosePassword();
    const alert = await screen.findByRole('alert', undefined, { timeout: 4500 });
    expect(alert.textContent).toContain("This page couldn't be loaded.");
    fireEvent.click(screen.getByRole('button', { name: 'Load it again' }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('keeps its words while the person leaves for the next page', async () => {
    const late = Promise.withResolvers<void>();
    const { router } = await openReady('none', late.promise);
    await screen.findByRole('heading', { name: 'Your account is ready' });
    // Without it the sign-in page waits for the offer.
    localStorage.clear();
    const leaving = router.navigate({ to: '/login' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByRole('heading', { name: 'Your account is ready' })).toBeDefined();
    late.resolve();
    await act(() => leaving);
  });

  it('does not offer protection again when going back after setting it up', async () => {
    const { router } = await openReady('working');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('stops calling the password too little once protection is set up on the open page', async () => {
    const { protect } = await openReady('none');
    await screen.findByText(/^You can protect it better now/);
    await protect();
    await waitFor(() => expect(screen.queryByText(/^You can protect it better now/)).toBeNull());
    expect(screen.queryByRole('heading', { name: 'Your account is ready' })).toBeNull();
  });

  it('takes the tab out of a pasted name', async () => {
    const { sent } = open('/sign-up');
    await nameWorkspace('Ada\tStudio');
    await choosePassword();
    await waitFor(() => expect(sent).toMatchObject([{ workspace: 'Ada Studio' }]));
  });

  it.each(['   ', '\u0958'.repeat(120)])('stays on the name when it is not one', async (name) => {
    open('/sign-up');
    await nameWorkspace(name);
    expect((await screen.findByRole('alert')).textContent).toBe(NAME_PROBLEM);
    expect(screen.queryByLabelText('Password')).toBeNull();
  });

  it('leads back to the name when the server refuses it', async () => {
    const details = [{ path: 'workspace', code: 'name_invalid' }];
    open('/sign-up', { answer: refusal('unprocessable', 422, details) });
    await nameWorkspace();
    await choosePassword();
    expect(await screen.findByLabelText('Name your workspace')).toHaveProperty(
      'value',
      'Ada Studio',
    );
    expect(screen.getByRole('alert').textContent).toBe(NAME_PROBLEM);
  });

  it.each([
    ['new', 'Create my account', /sign in with eve@example\.test/],
    ['no_password', 'Save and continue', /account for eve@example\.test is waiting/],
  ] as const)('names another address that came in meanwhile: %s', async (after, button, text) => {
    const answer = refusal('conflict', 409, [{ path: 'email', code: 'address_changed' }]);
    const { sent } = open('/sign-up', { answer, after, emailAfter: OTHER });
    await nameWorkspace();
    await choosePassword();
    await screen.findByText(text);
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([NOW_OTHER]);
    await choosePassword(PASSWORD, PASSWORD, button);
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent).toMatchObject([{ email: EMAIL }, { email: OTHER }]);
  });

  it('names another address that came in meanwhile when it has an account', async () => {
    const answer = refusal('conflict', 409, [{ path: 'email', code: 'address_changed' }]);
    open('/sign-up', { answer, after: 'ready', emailAfter: OTHER });
    await nameWorkspace();
    await choosePassword();
    await screen.findByText(`${OTHER} already has an account. Sign in with your password.`);
    expect(screen.getByText(NOW_OTHER)).toBeDefined();
  });

  it('asks only for a password when the operator made the account', async () => {
    const { sent } = open('/sign-up', { state: 'no_password' });
    await screen.findByText(/Choose a password for it/);
    expect(screen.getByRole('link', { name: 'Sign in to another account' })).toBeDefined();
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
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
    await screen.findByText(`${EMAIL} already has an account. Sign in with your password.`);
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeDefined();
  });

  it('says so when sign-up was switched off meanwhile', async () => {
    open('/sign-up', { answer: refusal('forbidden', 403), after: 'closed' });
    await nameWorkspace();
    await choosePassword();
    await screen.findByText(/You can't create an account here by yourself/);
  });
});
