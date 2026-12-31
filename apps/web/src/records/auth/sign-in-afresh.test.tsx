// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
  localStorage.clear();
});

const person = (id: string, name: string) => ({
  user: { id, displayName: name, email: `${name}@example.test`, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
  closedWorkspaces: [],
});
const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

// Ada is signed in. The first question about the account after signing out gets no answer until the test gives one.
function open(path: string, ...slowSignOuts: readonly Promise<Response>[]) {
  let account: object | null = person('usr_1', 'Ada');
  const signOut = Promise.withResolvers<void>();
  let signOuts = 0;
  const late: ((response: Response) => void)[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const { pathname } = new URL((input as Request).url);
      if (pathname === '/v1/auth/logout') {
        signOut.resolve();
        const slow = slowSignOuts[signOuts++];
        if (slow !== undefined) return slow;
        account = null;
        return new Response(null, { status: 204 });
      }
      if (pathname === '/v1/auth/login') {
        account = person('usr_2', 'Bob');
        return Response.json({ status: 'signed_in', userId: 'usr_2' });
      }
      if (pathname !== '/v1/me') return refused(404, 'not_found');
      if (account !== null) return Response.json(account);
      const { promise, resolve } = Promise.withResolvers<Response>();
      late.push(resolve);
      return promise;
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { history, late, queryClient, isSigningOut: signOut.promise };
}

async function signInAsBob(): Promise<void> {
  const email = await screen.findByLabelText('Email', {}, COLD);
  fireEvent.change(email, { target: { value: 'bob@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

warmUp(async () => {
  open('/settings/account');
  await screen.findByRole('button', { name: 'Ada' }, COLD);
  cleanup();
  open('/login?reason=expired');
  await screen.findByLabelText('Email', {}, COLD);
});

it('does not wait for what the page before asked after signing out', async () => {
  const { history, late } = open('/settings/account');
  await signOutAs('Ada');
  await screen.findByLabelText('Email', {}, COLD);
  await waitFor(() => expect(late).toHaveLength(1));
  await signInAsBob();
  await waitFor(() => expect(history.location.pathname).toBe('/'));
  await act(async () => late[0]?.(refused(401, 'unauthenticated')));
  expect(await screen.findByRole('button', { name: 'Bob' }, COLD)).toBeDefined();
  expect(history.location.pathname).toBe('/');
});

async function signOutAs(name: string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name }, COLD));
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
}

const FAILED = "Signing out didn't work. Try again.";

describe('a sign-out that fails after somebody else has signed in', () => {
  it.each([
    ['refused', () => refused(401, 'unauthenticated')],
    ['failed', () => refused(500, 'internal')],
  ])('leaves them alone: %s', async (_how, failure) => {
    const signingOut = Promise.withResolvers<Response>();
    const { history, queryClient, isSigningOut } = open('/settings/account', signingOut.promise);
    await signOutAs('Ada');
    await isSigningOut;
    // What the refusal of another request does.
    await act(async () => {
      queryClient.clear();
      history.push('/login?reason=expired');
    });
    await signInAsBob();
    expect(await screen.findByRole('button', { name: 'Bob' }, COLD)).toBeDefined();
    await act(async () => signingOut.resolve(failure()));
    // A refused request waits half a second for a new cookie.
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(history.location.pathname).toBe('/');
    expect(screen.getByRole('button', { name: 'Bob' })).toBeDefined();
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('leaves their own sign-out alone too', async () => {
    const [first, second] = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()];
    const { history, queryClient, isSigningOut } = open(
      '/settings/account',
      first.promise,
      second.promise,
    );
    await signOutAs('Ada');
    await isSigningOut;
    await act(async () => {
      queryClient.clear();
      history.push('/login?reason=expired');
    });
    await signInAsBob();
    await signOutAs('Bob');
    await act(async () => first.resolve(refused(401, 'unauthenticated')));
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(history.location.pathname).toBe('/');
    expect(screen.queryByText(FAILED)).toBeNull();
    await act(async () => second.resolve(refused(500, 'internal')));
    expect(await screen.findByText(FAILED)).toBeDefined();
    expect(history.location.pathname).toBe('/');
  });
});

it('keeps nothing of the person who was signed in before', async () => {
  const { history, queryClient } = open('/settings/account');
  await screen.findByRole('button', { name: 'Ada' }, COLD);
  queryClient.setQueryData(['posts of Ada'], []);
  await act(async () => history.push('/login?reason=expired&next=/settings/account'));
  await signInAsBob();
  expect(await screen.findByRole('button', { name: 'Bob' }, COLD)).toBeDefined();
  expect(screen.queryByText('Ada')).toBeNull();
  expect(queryClient.getQueryData(['posts of Ada'])).toBeUndefined();
});
