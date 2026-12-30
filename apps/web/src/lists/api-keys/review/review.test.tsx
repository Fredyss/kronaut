// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import type { Sponsored } from './requests.ts';

const KEY: Sponsored = {
  id: 'grt_1',
  kind: 'api_key',
  name: 'Reports',
  verifiedHost: null,
  redirectHost: null,
  workspaceId: 'ws_1',
  workspaceName: 'Studio',
  canRevoke: true,
  createdAt: '2026-12-01T10:00:00Z',
};
const AGENT: Sponsored = { ...KEY, id: 'grt_2', kind: 'oauth', name: 'Chat agent' };
const ELSEWHERE: Sponsored = { ...KEY, id: 'grt_3', name: 'Old key', canRevoke: false };

interface State {
  due: boolean;
  items: Sponsored[];
  confirmStatus: number;
  stillDue: boolean;
  dueAfterWrite: boolean;
  meReads: number;
}

function read(state: State, url: string): Response {
  if (url === '/v1/me/access-review') return Response.json({ items: state.items });
  if (url !== '/v1/me') {
    return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
  }
  state.meReads += 1;
  return Response.json({
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    secondFactor: {
      ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: false, setupUntil: null },
      passkeys: { counting: 0, stale: 0 },
    },
    accessReviewDue: state.due,
    workspaces: [],
    closedWorkspaces: [],
  });
}

function write(state: State, url: string): Response {
  if (url !== '/v1/me/access-review') {
    if (state.dueAfterWrite) state.due = true;
    state.items = state.items.filter(({ id }) => !url.includes(id));
    return new Response(null, { status: 204 });
  }
  if (state.confirmStatus === 409) {
    return Response.json({ error: { code: 'conflict', message: '' } }, { status: 409 });
  }
  state.due = state.stillDue;
  return new Response(null, { status: 204 });
}

function mount(path: string, start: Pick<State, 'due' | 'items'>) {
  const state: State = {
    ...start,
    confirmStatus: 204,
    stillDue: false,
    dueAfterWrite: false,
    meReads: 0,
  };
  const sent: { readonly path: string; readonly body: unknown }[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url).pathname;
      if (request.method === 'GET') return read(state, url);
      const text = await request.text();
      sent.push({ path: url, body: text === '' ? null : JSON.parse(text) });
      return write(state, url);
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { history, sent, state, router, queryClient };
}

async function click(name: string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name }));
}

const TITLE = 'Check your keys and agents';

warmUp(async () => {
  mount('/access-review', { due: true, items: [KEY] });
  await screen.findByRole('heading', { name: TITLE }, COLD);
});

afterEach(cleanup);

describe('checking keys and agents (AUTH-06)', () => {
  it('comes before the page the person opened, and goes on to it', async () => {
    const { history, sent } = mount('/settings/account?x=1', { due: true, items: [KEY, AGENT] });
    await screen.findByRole('heading', { name: TITLE });
    await screen.findByText('Reports');
    expect(screen.getByText('Chat agent')).toBeDefined();
    await click('The rest is mine');
    await waitFor(() => expect(history.location.pathname).toBe('/settings/account'));
    expect(sent).toEqual([{ path: '/v1/me/access-review', body: { shown: ['grt_1', 'grt_2'] } }]);
  });

  it('says whether an agent is verified, and nothing of the kind about a key', async () => {
    const items = [
      KEY,
      AGENT,
      { ...AGENT, id: 'grt_4', name: 'Known', verifiedHost: 'a.test', redirectHost: 'b.test' },
    ];
    mount('/access-review', { due: true, items });
    await screen.findByText('Known');
    expect(screen.getAllByText(/^Not verified:/)).toHaveLength(1);
    expect(screen.getByText('App details published at a.test')).toBeDefined();
    expect(screen.getAllByText(/^Its sign-in went to/)).toHaveLength(1);
  });

  it('stays away when nothing is due', async () => {
    const { history } = mount('/settings/account', { due: false, items: [KEY] });
    await screen.findByRole('heading', { name: 'Account', level: 2 });
    expect(history.location.pathname).toBe('/settings/account');
  });

  it('waits for the next page when the change happens on an open one', async () => {
    const { history, state, router, queryClient } = mount('/settings/account', {
      due: false,
      items: [KEY],
    });
    await screen.findByRole('heading', { name: 'Account', level: 2 });
    state.due = true;
    await queryClient.invalidateQueries({ queryKey: ['me'] });
    await router.navigate({ href: '/settings/account?x=1' });
    expect(history.location.pathname).toBe('/settings/account');
    await router.navigate({ href: '/settings/tags' });
    expect(history.location.pathname).toBe('/access-review');
  });

  it.each([
    [KEY, 'Revoke Reports', 'Revoke this API key?', '/v1/workspaces/ws_1/grants/grt_1/revoke'],
    [
      AGENT,
      'Revoke Chat agent',
      'Revoke this agent?',
      '/v1/workspaces/ws_1/agent-auth/connected/grt_2/revoke',
    ],
  ])('revokes $kind and confirms the rest', async (item, button, title, path) => {
    const { sent } = mount('/access-review', { due: true, items: [item] });
    await click(button);
    await screen.findByText(title);
    await click('Revoke');
    await screen.findByText('No active keys or agents are left.');
    expect(sent.map((one) => one.path)).toEqual([path]);
    await click('Continue');
    await waitFor(() => expect(sent.at(-1)?.body).toEqual({ shown: [] }));
  });

  it('says so when an agent came in right after the confirmation', async () => {
    const { state, history } = mount('/access-review', { due: true, items: [KEY] });
    await screen.findByText('Reports');
    state.stillDue = true;
    state.items = [KEY, AGENT];
    await click('The rest is mine');
    await screen.findByRole('alert');
    await screen.findByText('Chat agent');
    expect(history.location.pathname).toBe('/access-review');
  });

  it('comes before an agent is allowed', async () => {
    const { history } = mount('/agent-auth/authorize?client_id=c', { due: true, items: [KEY] });
    await screen.findByRole('heading', { name: TITLE });
    expect(history.location.href).toContain(
      encodeURIComponent('/agent-auth/authorize?client_id=c'),
    );
  });

  it('comes on the next page after a password change in the app', async () => {
    const { router, state, history } = mount('/settings/account', { due: false, items: [KEY] });
    await click('Change password');
    const typed = { 'Current password': 'old password 1', 'New password': 'a new long password' };
    for (const [label, value] of Object.entries({
      ...typed,
      'Repeat new password': typed['New password'],
    })) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    const passwordCard = screen.getByLabelText('Current password').closest('form');
    if (passwordCard === null) throw new Error('no form');
    state.dueAfterWrite = true;
    fireEvent.submit(passwordCard);
    await screen.findByText(/Password changed/);
    await waitFor(() => expect(state.meReads).toBeGreaterThan(1));
    await router.navigate({ href: '/settings/tags' });
    expect(history.location.pathname).toBe('/access-review');
  });

  it('says whom to ask when the person may not revoke', async () => {
    mount('/access-review', { due: true, items: [ELSEWHERE] });
    await screen.findByText(/Ask an owner or admin/);
    expect(screen.queryByRole('button', { name: /Revoke/ })).toBeNull();
  });

  it('shows the new list when something was added in the meantime', async () => {
    const { state, history } = mount('/access-review', { due: true, items: [KEY] });
    await screen.findByText('Reports');
    state.confirmStatus = 409;
    state.items = [KEY, AGENT];
    await click('The rest is mine');
    await screen.findByRole('alert');
    await screen.findByText('Chat agent');
    expect(history.location.pathname).toBe('/access-review');
  });
});
