// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { ME_KEY, type Me } from '../../base/api/me.ts';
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

type Account = ReturnType<typeof person> & { readonly secondFactor?: Me['secondFactor'] };

const APP: Me['secondFactor'] = {
  ...{ state: 'working', totp: 'on', recoveryCodesLeft: 10, needed: false, setupUntil: null },
  passkeys: { counting: 0, stale: 0 },
};

const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

// The test answers every save itself, and the questions about the account while `slow` is on.
function open(secondFactor?: Me['secondFactor']) {
  const account: Account = person('usr_1', 'ada');
  const server = {
    account: secondFactor === undefined ? account : { ...account, secondFactor },
    slow: false,
  };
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
  const answer = async (response: Response, index = 0) => {
    await waitFor(() => expect(saves).toHaveLength(index + 1));
    await act(async () => saves[index]?.(response));
  };
  return { server, reads, history, queryClient, answer };
}

const nameField = () => screen.getByLabelText<HTMLInputElement>('Name');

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
  async (what, save, change) => {
    const { server, queryClient, reads, answer } = open();
    await save();
    server.account = person('usr_2', 'bob');
    server.slow = true;
    await answer(Response.json({ user: { ...server.account.user, ...change } }));
    await waitFor(() => expect(reads).toHaveLength(1));
    expect(queryClient.getQueryData(ME_KEY)).toEqual(person('usr_1', 'ada'));
    expect(screen.queryByText('Name saved.') !== null).toBe(what === 'name');
    await act(async () => reads[0]?.());
    expect(await screen.findByRole('button', { name: 'bob@example.test' })).toBeDefined();
  },
);

it.each([
  ['name', saveName],
  ['language', pickCzech],
])(
  'leads to the sign-in page when the session is over and a %s is refused',
  async (_what, save) => {
    const { history, answer } = open();
    await save();
    await answer(refused(401, 'unauthenticated'));
    // The request is sent once more, in case it crossed a new cookie.
    await answer(refused(401, 'unauthenticated'), 1);
    await waitFor(() => expect(history.location.pathname).toBe('/login'), COLD);
    expect(history.location.search).toContain('reason=expired');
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
    expect(nameField().value).toBe('Grace');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save' }).disabled).toBe(true);
    expect(reads).toHaveLength(1);
  });

  it('offers no name to them that was typed for the person before', async () => {
    const { server, answer } = open();
    await saveName();
    server.account = person('usr_2', 'bob');
    server.account.user.displayName = 'Bob';
    await answer(refused(500, 'internal'));
    expect(await screen.findByRole('button', { name: 'Bob' })).toBeDefined();
    expect(nameField().value).toBe('Bob');
  });

  it('offers no password of the second factor card to them', async () => {
    const { server, queryClient } = open(APP);
    fireEvent.click(await screen.findByRole('button', { name: 'Make new codes' }, COLD));
    const field = () =>
      screen.queryByLabelText<HTMLInputElement>('Password', { selector: 'input' });
    fireEvent.change(field() as HTMLInputElement, { target: { value: 'typed by Ada' } });
    await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
    expect(field()?.value).toBe('typed by Ada');
    server.account = { ...person('usr_2', 'bob'), secondFactor: APP };
    await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
    expect(await screen.findByRole('button', { name: 'bob@example.test' })).toBeDefined();
    expect(field()).toBeNull();
  });

  it('offers no password to them either', async () => {
    const { server, queryClient } = open();
    fireEvent.click(await screen.findByRole('button', { name: 'Change password' }, COLD));
    const field = () => screen.getByLabelText<HTMLInputElement>('New password');
    fireEvent.change(field(), { target: { value: 'typed by Ada' } });
    await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
    expect(field().value).toBe('typed by Ada');
    server.account = person('usr_2', 'bob');
    await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
    expect(await screen.findByRole('button', { name: 'bob@example.test' })).toBeDefined();
    expect(screen.queryByLabelText('New password')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(field().value).toBe('');
  });
});

it.each(['Grace Hopper', 'Grace '])(
  'keeps what was typed while the name was being saved: "%s"',
  async (typed) => {
    const { server, answer } = open();
    await saveName();
    fireEvent.change(nameField(), { target: { value: typed } });
    server.account.user.displayName = 'Grace';
    await answer(named());
    expect(await screen.findByText('Name saved.')).toBeDefined();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(nameField().value).toBe(typed);
  },
);

it('never shows the old name after a new one is saved', async () => {
  const { answer, server } = open();
  await saveName();
  const shown: string[] = [];
  const field = nameField();
  const write = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(field, 'value', {
    configurable: true,
    get: () => write?.get?.call(field) as string,
    set: (value: string) => {
      shown.push(value);
      write?.set?.call(field, value);
    },
  });
  server.account.user.displayName = 'Grace';
  await answer(named());
  expect(await screen.findByRole('button', { name: 'Grace' })).toBeDefined();
  await waitFor(() => expect(field.value).toBe('Grace'));
  expect(shown).not.toContain('');
});

it('shows a saved name in the field also after leaving the page meanwhile', async () => {
  const { server, history, answer } = open();
  await saveName();
  await act(async () => history.push('/settings/approvals'));
  await waitFor(() => expect(screen.queryByLabelText('Name')).toBeNull(), COLD);
  await act(async () => history.push('/settings/account'));
  await screen.findByLabelText('Name', {}, COLD);
  server.account.user.displayName = 'Grace';
  await answer(named());
  await waitFor(() => expect(nameField().value).toBe('Grace'));
});

it('asks for the account again when the answer to a name is lost', async () => {
  const { server, answer } = open();
  await saveName();
  server.account.user.displayName = 'Grace';
  await answer(refused(502, 'internal'));
  expect(await screen.findByRole('button', { name: 'Grace' })).toBeDefined();
});
