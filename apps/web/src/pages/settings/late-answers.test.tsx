// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { ME_KEY } from '../../base/api/me.ts';
import { loadLocale } from '../../base/locale/i18n.ts';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
  sessionStorage.clear();
});

const person = (id: string, name: string) => ({
  user: { id, displayName: null as string | null, email: `${name}@example.test`, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
  closedWorkspaces: [],
});

const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

// The test answers every save itself, and the questions about the account while `slow` is on.
function open() {
  const server = { account: person('usr_1', 'ada'), slow: false };
  const reads: (() => void)[] = [];
  const saves: ((response: Response) => void)[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const { promise, resolve } = Promise.withResolvers<Response>();
      if (request.method === 'PATCH') {
        saves.push(resolve);
        return promise;
      }
      if (new URL(request.url).pathname !== '/v1/me') return refused(404, 'not_found');
      const answer = Response.json(server.account);
      if (!server.slow) return answer;
      reads.push(() => resolve(answer));
      return promise;
    },
  });
  const history = createMemoryHistory({ initialEntries: ['/settings/account'] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  const answer = async (response: Response) => {
    await waitFor(() => expect(saves).toHaveLength(1));
    await act(async () => saves[0]?.(response));
  };
  return { server, reads, history, queryClient, answer };
}

async function saveName(): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Name', {}, COLD), { target: { value: 'Grace' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
}

async function pickCzech(): Promise<void> {
  const list = await screen.findByLabelText<HTMLSelectElement>('Language', {}, COLD);
  await waitFor(() => expect(list.options[2]?.disabled).toBe(false));
  fireEvent.change(list, { target: { value: 'cs' } });
}

warmUp(async () => {
  await Promise.all([loadLocale('sk'), loadLocale('cs')]);
  open();
  await screen.findByLabelText('Name', {}, COLD);
});

const named = () =>
  Response.json({ user: { ...person('usr_1', 'ada').user, displayName: 'Grace' } });

describe('an answer that comes after somebody else has signed in', () => {
  it.each([
    ['a name is saved', saveName, named],
    ['a name fails', saveName, () => refused(500, 'internal')],
    ['a name is refused', saveName, () => refused(401, 'unauthenticated')],
    ['a language fails', pickCzech, () => refused(500, 'internal')],
    ['a language is refused', pickCzech, () => refused(401, 'unauthenticated')],
  ])('says and changes nothing: %s', async (_what, save, late) => {
    const { server, history, queryClient, answer } = open();
    await save();
    server.account = person('usr_2', 'bob');
    // What signing out does.
    act(() => queryClient.clear());
    await act(async () => history.push('/settings/approvals'));
    expect(await screen.findByRole('button', { name: 'bob@example.test' }, COLD)).toBeDefined();
    await answer(late());
    // A refused request waits half a second for a new cookie.
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(history.location.pathname).toBe('/settings/approvals');
    expect(screen.getByRole('button', { name: 'bob@example.test' })).toBeDefined();
    expect(screen.queryByText(/saved|neuložil/)).toBeNull();
  });
});

it('keeps a saved name when an older answer about the account comes after it', async () => {
  const { server, reads, queryClient, answer } = open();
  await saveName();
  server.slow = true;
  void queryClient.refetchQueries({ queryKey: ME_KEY });
  await waitFor(() => expect(reads).toHaveLength(1));
  server.account.user.displayName = 'Grace';
  await answer(named());
  await waitFor(() => expect(reads).toHaveLength(2));
  expect(await screen.findByRole('button', { name: 'Grace' })).toBeDefined();
  for (const read of reads) await act(async () => read());
  expect(screen.getByRole('button', { name: 'Grace' })).toBeDefined();
});

it.each([
  ['name', saveName, { displayName: 'Grace' }],
  ['language', pickCzech, { locale: 'cs' }],
])(
  'keeps a %s out of this account when another tab has signed in as somebody else',
  async (_what, save, change) => {
    const { server, queryClient, reads, answer } = open();
    await save();
    server.account = person('usr_2', 'bob');
    server.slow = true;
    await answer(Response.json({ user: { ...server.account.user, ...change } }));
    await waitFor(() => expect(reads).toHaveLength(1));
    expect(queryClient.getQueryData(ME_KEY)).toEqual(person('usr_1', 'ada'));
    await act(async () => reads[0]?.());
    expect(await screen.findByRole('button', { name: 'bob@example.test' })).toBeDefined();
  },
);

describe('when another tab has signed in as somebody else', () => {
  it('writes a saved name into their account, also when this page knows them already', async () => {
    const { server, reads, queryClient, answer } = open();
    await saveName();
    server.account = person('usr_2', 'bob');
    await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
    expect(await screen.findByRole('button', { name: 'bob@example.test' })).toBeDefined();
    server.slow = true;
    await answer(Response.json({ user: { ...server.account.user, displayName: 'Grace' } }));
    expect(await screen.findByRole('button', { name: 'Grace' })).toBeDefined();
    expect(screen.getByText('Name saved.')).toBeDefined();
    expect(reads).toHaveLength(1);
  });

  it('offers no name to them that was typed for the person before', async () => {
    const { server, answer } = open();
    await saveName();
    server.account = person('usr_2', 'bob');
    server.account.user.displayName = 'Bob';
    await answer(refused(500, 'internal'));
    expect(await screen.findByRole('button', { name: 'Bob' })).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Bob');
  });
});

it('asks for the account again when the answer to a name is lost', async () => {
  const { server, answer } = open();
  await saveName();
  server.account.user.displayName = 'Grace';
  await answer(refused(502, 'internal'));
  expect(await screen.findByRole('button', { name: 'Grace' })).toBeDefined();
});
