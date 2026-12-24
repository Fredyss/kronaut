// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const STUDIO = { id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true };
const CLOSED = { id: 'ws_1', name: 'Studio', deleteAfter: '2026-12-31T10:00:00.000Z' };
const DELETE = 'POST /v1/workspaces/ws_1/deletion';
const UNDO = 'POST /v1/me/closed-workspaces/ws_1/undo-deletion';
const PASSWORD = 'POST /v1/auth/reauthenticate';

function refusal(status: number, code: string, detail?: string): Response {
  const details = detail === undefined ? {} : { details: [{ path: '', code: detail }] };
  return Response.json({ error: { code, message: '', ...details } }, { status });
}

interface Server {
  workspaces: (typeof STUDIO)[];
  closed: (typeof CLOSED)[];
  confirmed: boolean;
  refuse: (() => Response) | null;
  loseAnswer: boolean;
  undone: { canceledPosts: number; evergreenPosts: number };
  readonly bodies: unknown[];
  readonly calls: string[];
}

function change(server: Server, apply: () => object): Response {
  if (!server.confirmed) return refusal(403, 'forbidden', 'reauth_required');
  if (server.refuse !== null) return server.refuse();
  const body = apply();
  if (server.loseAnswer) throw new TypeError('network');
  return Response.json(body);
}

function answer(server: Server, call: string): Response {
  switch (call) {
    case 'GET /v1/me':
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
        workspaces: server.workspaces,
        closedWorkspaces: server.closed,
      });
    case 'GET /v1/workspaces/ws_1/exports':
      return Response.json({ items: [] });
    case PASSWORD:
      server.confirmed = true;
      return Response.json({ reauthenticatedAt: '2026-12-24T10:00:00.000Z' });
    case DELETE:
      return change(server, () => {
        server.workspaces = server.workspaces.filter(({ id }) => id !== 'ws_1');
        server.closed = [CLOSED];
        return { deleteAfter: CLOSED.deleteAfter };
      });
    case UNDO:
      return change(server, () => {
        server.workspaces = [STUDIO];
        server.closed = [];
        return server.undone;
      });
    default:
      return refusal(404, 'not_found');
  }
}

function mount(path: string, overrides: Partial<Server> = {}) {
  const server: Server = {
    workspaces: [STUDIO],
    closed: [],
    confirmed: true,
    refuse: null,
    loseAnswer: false,
    undone: { canceledPosts: 0, evergreenPosts: 0 },
    bodies: [],
    calls: [],
    ...overrides,
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      const request = raw as Request;
      const call = `${request.method} ${new URL(request.url).pathname}`;
      if (request.method !== 'GET') server.calls.push(call);
      if (call === DELETE) server.bodies.push(await request.json());
      return answer(server, call);
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { server, history };
}

const DATA = '/settings/workspace-data';
const ACCOUNT = '/settings/account';

warmUp(async () => {
  mount(DATA);
  await screen.findByRole('heading', { name: 'Workspace data' }, COLD);
  cleanup();
  mount(ACCOUNT);
  await screen.findByRole('combobox', { name: 'Language' }, COLD);
});

async function openDialog(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Delete workspace' }));
  return await screen.findByRole('dialog', { name: 'Delete Studio?' });
}

function typeName(dialog: HTMLElement, name: string): HTMLElement {
  fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: name } });
  return within(dialog).getByRole('button', { name: 'Delete workspace' });
}

async function givePassword(): Promise<void> {
  const field = await screen.findByLabelText('Password', { selector: 'input' });
  fireEvent.change(field, { target: { value: 'correct horse' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
}

describe('deleting a workspace', () => {
  it('needs a typed name, then leaves for the account page', async () => {
    const { server, history } = mount(DATA);
    const dialog = await openDialog();
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(4);
    expect(typeName(dialog, ' ')).toHaveProperty('disabled', true);
    expect(server.calls).toEqual([]);
    fireEvent.click(typeName(dialog, 'Studio'));
    const closed = await screen.findByRole('region', { name: 'Closed workspaces' });
    expect(within(closed).getByText(/Will be deleted after Dec 31, 2026/)).toBeTruthy();
    expect(server.bodies).toEqual([{ name: 'Studio' }]);
    expect(history.location.pathname).toBe(ACCOUNT);
  });

  it('asks for the password and keeps the typed name', async () => {
    const { server } = mount(DATA, { confirmed: false });
    fireEvent.click(typeName(await openDialog(), 'Studio'));
    await screen.findByText('Deleting a workspace needs your password.');
    expect(screen.queryByRole('dialog', { name: 'Delete Studio?' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Studio?' });
    expect(within(dialog).getByRole('textbox')).toHaveProperty('value', 'Studio');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete workspace' }));
    await givePassword();
    await screen.findByRole('region', { name: 'Closed workspaces' });
    expect(server.calls).toEqual([DELETE, DELETE, PASSWORD, DELETE]);
  });

  it.each([
    [422, 'unprocessable', 'That is not the name of this workspace.'],
    [409, 'conflict', /An export is still being made/],
  ] as const)('says what a %i means, until the name is edited', async (status, code, text) => {
    mount(DATA, { refuse: () => refusal(status, code) });
    const dialog = await openDialog();
    fireEvent.click(typeName(dialog, 'Stu'));
    expect((await within(dialog).findByRole('alert')).textContent).toMatch(text);
    typeName(dialog, 'Studio');
    await waitFor(() => expect(within(dialog).queryByRole('alert')).toBeNull());
  });

  it('starts an export instead', async () => {
    const { server } = mount(DATA);
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Make an export' }));
    await waitFor(() => expect(server.calls).toEqual(['POST /v1/workspaces/ws_1/exports']));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('believes the server when the answer is lost, and never turns to another workspace', async () => {
    const other = { ...STUDIO, id: 'ws_2', name: 'Other' };
    mount(DATA, { loseAnswer: true, workspaces: [STUDIO, other] });
    fireEvent.click(typeName(await openDialog(), 'Studio'));
    await screen.findByText('Other');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('undoing it', () => {
  async function undo(): Promise<void> {
    fireEvent.click(await screen.findByRole('button', { name: 'Undo deletion' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open again' }));
  }

  it('opens the workspace and says what stays canceled', async () => {
    const { server } = mount(ACCOUNT, {
      workspaces: [],
      closed: [CLOSED],
      confirmed: false,
      undone: { canceledPosts: 3, evergreenPosts: 1 },
    });
    await undo();
    await screen.findByText('Opening a workspace again needs your password.');
    await givePassword();
    await screen.findByText('Studio is open again.');
    expect(screen.getByText(/^3 posts were canceled/)).toBeTruthy();
    expect(screen.getByText(/^1 of them is an evergreen post/)).toBeTruthy();
    expect(server.calls).toEqual([UNDO, PASSWORD, UNDO]);
    expect(await screen.findByRole('link', { name: 'Calendar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Undo deletion' })).toBeNull();
  });

  it('leaves the counts out when nothing was canceled', async () => {
    mount(ACCOUNT, { workspaces: [], closed: [CLOSED] });
    await undo();
    await screen.findByText('Studio is open again.');
    expect(screen.queryByText(/canceled/)).toBeNull();
    expect(screen.queryByText(/evergreen/)).toBeNull();
  });

  it.each([
    [409, 'conflict', /The 7 days are over/],
    [404, 'not_found', /can't be opened again from here/],
  ] as const)('says what a %i means', async (status, code, text) => {
    mount(ACCOUNT, {
      workspaces: [],
      closed: [CLOSED],
      refuse: () => refusal(status, code),
    });
    await undo();
    expect((await screen.findByRole('alert')).textContent).toMatch(text);
  });
});

describe('without an open workspace', () => {
  it.each(['/', '/channels', DATA])('explains itself on %s', async (path) => {
    mount(path, { workspaces: [] });
    await screen.findByRole('heading', { name: 'You have no open workspace' });
    const rail = screen.getByRole('navigation', { name: 'Main' });
    expect(within(rail).getAllByRole('link')).toHaveLength(1);
    fireEvent.click(screen.getByRole('link', { name: 'Account settings' }));
    expect(await screen.findByRole('combobox', { name: 'Language' })).toBeTruthy();
    const sections = screen.getByRole('navigation', { name: 'Settings sections' });
    expect(within(sections).getAllByRole('link')).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Closed workspaces' })).toBeNull();
  });
});
