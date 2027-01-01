// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { ME_KEY } from '../../base/api/me.ts';
import { entryOf, put } from '../../base/api/session-change.ts';
import { SIGNED_IN_KEY } from '../../base/api/session-watch.ts';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  clearToasts();
  localStorage.clear();
});

const person = (id: string, name: string) => ({
  user: { id, displayName: name, email: `${name}@example.test`, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
  closedWorkspaces: [],
});
const ADA = person('usr_1', 'Ada');
const BOB = person('usr_2', 'Bob');
const SWITCHES = '/v1/workspaces/ws_1/notification-preferences';
const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

// The test answers every save of the email switches itself. While `slow` is on, a question about the account gets no
// answer as long as nobody is signed in. `late` holds an answer back that is already about the one signed in then.
function open(path: string, first: object | null = ADA) {
  const server = {
    ...{ account: first, next: BOB, slow: false },
    late: null as Promise<Response | null> | null,
  };
  const saves: ((response: Response) => void)[] = [];
  const calls: string[] = [];
  const answers: Record<string, () => Response | Promise<Response>> = {
    'POST /v1/auth/logout': () => {
      server.account = null;
      return new Response(null, { status: 204 });
    },
    'POST /v1/auth/login': () => {
      server.account = server.next;
      return Response.json({ status: 'signed_in', userId: server.next.user.id });
    },
    'GET /v1/me': () => {
      const answer = Response.json(server.account);
      if (server.late !== null) return server.late.then((other) => other ?? answer);
      if (server.account !== null) return answer;
      return server.slow ? new Promise(() => undefined) : refused(401, 'unauthenticated');
    },
    [`GET ${SWITCHES}`]: () =>
      Response.json({ email: { failures: true, approvals: true, channels: true } }),
    [`PUT ${SWITCHES}`]: () => new Promise((resolve) => saves.push(resolve)),
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const { method, url } = input as Request;
      const call = `${method} ${new URL(url).pathname}`;
      calls.push(call);
      return answers[call]?.() ?? refused(404, 'not_found');
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const loadedAt: string[] = [];
  const loadPage = vi.fn(() => void loadedAt.push(history.location.pathname));
  const { router, queryClient } = createApp(client, history, loadPage);
  render(<App router={router} queryClient={queryClient} client={client} />);
  const askAgain = () =>
    act(() => queryClient.refetchQueries({ queryKey: ME_KEY }).catch(() => undefined));
  return { server, client, calls, saves, queryClient, history, loadPage, loadedAt, askAgain };
}

async function signIn(): Promise<void> {
  const email = await screen.findByLabelText('Email', {}, COLD);
  fireEvent.change(email, { target: { value: 'bob@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

warmUp(async () => {
  open('/settings/notifications');
  await screen.findByRole('switch', { name: 'Failures' }, COLD);
  cleanup();
  open('/login?reason=expired');
  await screen.findByLabelText('Email', {}, COLD);
});

const signedInElsewhere = () => {
  const newValue = crypto.randomUUID();
  localStorage.setItem(SIGNED_IN_KEY, newValue);
  const event = new StorageEvent('storage', { key: SIGNED_IN_KEY, newValue });
  return act(async () => void window.dispatchEvent(event));
};
const shown = (persisted: boolean) => Object.assign(new Event('pageshow'), { persisted });
const cameBack = () => act(async () => void window.dispatchEvent(shown(true)));

describe('a page that had a session before', () => {
  it('loads the sign-in page anew after signing out, whatever is unsaved or on its way', async () => {
    localStorage.setItem(SIGNED_IN_KEY, 'an earlier one');
    const { calls, history, saves, loadPage } = open('/settings/notifications');
    fireEvent.click(await screen.findByRole('switch', { name: 'Failures' }, COLD));
    fireEvent.click(screen.getByRole('switch', { name: 'Approvals' }));
    await waitFor(() => expect(saves).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Ada' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(loadPage).toHaveBeenCalledExactlyOnceWith('/login', false));
    expect(localStorage.getItem(SIGNED_IN_KEY)).toBeNull();
    const asked = calls.length;
    // The browser needs a moment to load it, and nothing may start or end in it.
    await act(async () => saves[0]?.(refused(401, 'unauthenticated')));
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(calls).toHaveLength(asked);
    expect(history.location.pathname).toBe('/settings/notifications');
  });

  it.each([
    ['somebody else', BOB],
    ['the same person', ADA],
  ])('loads anew after %s has signed in on it', async (_who, next) => {
    const { server, loadPage, loadedAt, askAgain } = open('/settings/notifications');
    await screen.findByRole('button', { name: 'Ada' }, COLD);
    server.account = null;
    server.next = next;
    await askAgain();
    server.slow = true;
    await signIn();
    await waitFor(() => expect(loadPage).toHaveBeenCalledExactlyOnceWith(undefined, true));
    // The state of this address stays, so it has to be the one that the sign-in leads to.
    expect(loadedAt).toEqual(['/']);
  });

  it.each([
    [401, 'unauthenticated'],
    [404, 'not_found'],
  ])('takes no late answer while it goes: %i', async (status, code) => {
    const { server, history, saves, loadPage, askAgain } = open('/settings/notifications');
    fireEvent.click(await screen.findByRole('switch', { name: 'Failures' }, COLD));
    await waitFor(() => expect(saves).toHaveLength(1));
    server.account = BOB;
    await askAgain();
    expect(loadPage).toHaveBeenCalled();
    await act(async () => saves[0]?.(refused(status, code)));
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(history.location.pathname).toBe('/settings/notifications');
    expect(screen.queryByText(/notification settings weren't saved/)).toBeNull();
  });

  it('ends nothing with a refusal that came just before it goes', async () => {
    const { server, history, saves, loadPage, askAgain } = open('/settings/notifications');
    fireEvent.click(await screen.findByRole('switch', { name: 'Failures' }, COLD));
    await waitFor(() => expect(saves).toHaveLength(1));
    server.account = BOB;
    await act(async () => saves[0]?.(refused(401, 'unauthenticated')));
    await askAgain();
    expect(loadPage).toHaveBeenCalled();
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(history.location.pathname).toBe('/settings/notifications');
  });

  it('asks who is signed in when another tab signs in, and loads anew for somebody else', async () => {
    const { server, calls, loadPage } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    const asked = calls.length;
    await signedInElsewhere();
    await waitFor(() => expect(calls.slice(asked)).toEqual(['GET /v1/me']));
    expect(loadPage).not.toHaveBeenCalled();
    server.account = BOB;
    put('password', { phase: 'lost', until: 0 });
    await signedInElsewhere();
    await waitFor(() => expect(loadPage).toHaveBeenCalledTimes(1));
    // A reload would tell the next person about it.
    expect(entryOf('password')).toBeUndefined();
  });
});

describe('a page that does not know who is signed in now', () => {
  async function withWaitingSwitch() {
    const app = open('/settings/notifications');
    fireEvent.click(await screen.findByRole('switch', { name: 'Failures' }, COLD));
    fireEvent.click(screen.getByRole('switch', { name: 'Approvals' }));
    await waitFor(() => expect(app.saves).toHaveLength(1));
    const answer = Promise.withResolvers<Response | null>();
    app.server.late = answer.promise;
    await signedInElsewhere();
    const email = { failures: false, approvals: true, channels: true };
    await act(async () => app.saves[0]?.(Response.json({ email })));
    const questions = () => app.calls.filter((call) => call === 'GET /v1/me').length;
    return {
      ...app,
      questions,
      answer: (other: Response | null) => act(async () => answer.resolve(other)),
    };
  }

  it('sends nothing as the next person', async () => {
    const { calls, saves, questions, loadPage, answer } = await withWaitingSwitch();
    expect(questions()).toBe(2);
    await answer(Response.json(BOB));
    await waitFor(() => expect(loadPage).toHaveBeenCalledExactlyOnceWith(undefined, false));
    expect(saves).toHaveLength(1);
    expect(calls.at(-1)).toBe('GET /v1/me');
  });

  it('goes on once it is the same person', async () => {
    const { saves, loadPage, answer } = await withWaitingSwitch();
    expect(saves).toHaveLength(1);
    await answer(null);
    await waitFor(() => expect(saves).toHaveLength(2));
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('goes on after a new question when the first one hangs', async () => {
    const { server, client, saves, questions } = await withWaitingSwitch();
    server.late = null;
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 31_000 });
    await act(() => client.get({ url: SWITCHES }).then(() => undefined));
    expect(questions()).toBe(3);
    await waitFor(() => expect(saves).toHaveLength(2));
  });

  it('says that a save failed when nobody can tell', async () => {
    const { saves, answer } = await withWaitingSwitch();
    await answer(refused(404, 'not_found'));
    expect(await screen.findByText(/notification settings weren't saved/)).toBeDefined();
    expect(saves).toHaveLength(1);
  });

  it('takes no answer to an older question', async () => {
    const { server, calls, queryClient, loadPage } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    const older = Promise.withResolvers<null>();
    server.late = older.promise;
    void queryClient.refetchQueries({ queryKey: ME_KEY });
    await waitFor(() => expect(calls.at(-1)).toBe('GET /v1/me'));
    server.late = null;
    server.account = BOB;
    await signedInElsewhere();
    // It never comes, and nobody waits for it.
    await waitFor(() => expect(loadPage).toHaveBeenCalledTimes(1));
  });

  it('asks again when somebody has signed in during the question', async () => {
    const { server, calls, queryClient, loadPage } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    const older = Promise.withResolvers<null>();
    server.late = older.promise;
    void queryClient.refetchQueries({ queryKey: ME_KEY });
    await waitFor(() => expect(calls.at(-1)).toBe('GET /v1/me'));
    server.late = null;
    server.account = BOB;
    localStorage.setItem(SIGNED_IN_KEY, 'a later one');
    await act(async () => older.resolve(null));
    await waitFor(() => expect(loadPage).toHaveBeenCalledTimes(1));
  });

  it('lets the person sign in, also when another tab has signed in and out meanwhile', async () => {
    const { server, calls, askAgain } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    server.account = null;
    await askAgain();
    await screen.findByLabelText('Email', {}, COLD);
    server.account = ADA;
    await signedInElsewhere();
    server.account = null;
    localStorage.removeItem(SIGNED_IN_KEY);
    await signIn();
    await waitFor(() => expect(calls).toContain('POST /v1/auth/login'));
  });

  it.each(['is on its way', 'fails'])(
    'sends nothing of the session before when the question after a new sign-in %s',
    async (what) => {
      const { server, calls, client, askAgain } = open('/settings/notifications');
      await screen.findByRole('switch', { name: 'Failures' }, COLD);
      server.account = null;
      await askAgain();
      const failed = Promise.resolve(refused(404, 'not_found'));
      server.late = what === 'fails' ? failed : new Promise(() => undefined);
      await signIn();
      await waitFor(() => expect(calls).toContain('POST /v1/auth/login'));
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      client.post({ url: '/v1/next' }).catch(() => undefined);
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(calls).not.toContain('POST /v1/next');
    },
  );

  it('asks nothing when another tab signs out', async () => {
    const { calls } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    const asked = calls.length;
    const event = new StorageEvent('storage', { key: SIGNED_IN_KEY, newValue: null });
    await act(async () => void window.dispatchEvent(event));
    expect(calls).toHaveLength(asked);
  });

  it.each([
    ['the same person', () => null],
    ['somebody else', () => Response.json(BOB)],
  ])('sends nothing more once it goes, also when the answer names %s', async (_who, other) => {
    const { saves, loadPage, answer } = await withWaitingSwitch();
    await cameBack();
    expect(loadPage).toHaveBeenCalledTimes(1);
    await answer(other());
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(saves).toHaveLength(1);
    expect(loadPage).toHaveBeenCalledTimes(1);
  });
});

describe('a page that the browser kept and shows again', () => {
  it('loads anew at once when somebody has signed in or out since', async () => {
    const { calls, loadPage } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    localStorage.setItem(SIGNED_IN_KEY, 'a later one');
    const asked = calls.length;
    await act(async () => void window.dispatchEvent(shown(false)));
    expect(loadPage).not.toHaveBeenCalled();
    await cameBack();
    expect(loadPage).toHaveBeenCalledExactlyOnceWith(undefined, false);
    expect(calls).toHaveLength(asked);
  });

  it('asks who is signed in when the browser keeps no mark', async () => {
    const { server, loadPage } = open('/settings/notifications');
    await screen.findByRole('switch', { name: 'Failures' }, COLD);
    await cameBack();
    expect(loadPage).not.toHaveBeenCalled();
    server.account = BOB;
    await cameBack();
    await waitFor(() => expect(loadPage).toHaveBeenCalledTimes(1));
  });
});

it('does not load anew for the first sign-in, or when the same person is asked about', async () => {
  const { server, calls, queryClient, loadPage, askAgain } = open('/login?reason=expired', null);
  await signedInElsewhere();
  expect(calls).not.toContain('GET /v1/me');
  // A question from before the sign-in can hang, and nobody may wait for it.
  server.slow = true;
  void queryClient.prefetchQuery({ queryKey: ME_KEY, queryFn: () => new Promise(() => undefined) });
  await signIn();
  expect(await screen.findByRole('button', { name: 'Bob' }, COLD)).toBeDefined();
  await askAgain();
  expect(loadPage).not.toHaveBeenCalled();
  expect(localStorage.getItem(SIGNED_IN_KEY)).not.toBeNull();
});
