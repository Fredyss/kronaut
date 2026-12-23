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
  workspaceId: 'ws_1',
  workspaceName: 'Studio',
  canRevoke: true,
  createdAt: '2026-12-01T10:00:00Z',
};
const AGENT: Sponsored = { ...KEY, id: 'grt_2', kind: 'oauth', name: 'Chat agent' };
const ELSEWHERE: Sponsored = { ...KEY, id: 'grt_3', name: 'Old key', canRevoke: false };

function mount(path: string, start: { readonly due: boolean; readonly items: Sponsored[] }) {
  const state = { ...start, confirmStatus: 204 };
  const sent: { readonly path: string; readonly body: unknown }[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url).pathname;
      if (request.method === 'GET' && url === '/v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          secondFactor: { totp: 'on', recoveryCodesLeft: 9, needed: false, setupUntil: null },
          accessReviewDue: state.due,
          workspaces: [],
        });
      }
      if (request.method === 'GET' && url === '/v1/me/access-review') {
        return Response.json({ items: state.items });
      }
      if (request.method === 'GET') {
        return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
      }
      const text = await request.text();
      sent.push({ path: url, body: text === '' ? null : JSON.parse(text) });
      if (url !== '/v1/me/access-review') {
        state.items = state.items.filter(({ id }) => !url.includes(id));
        return new Response(null, { status: 204 });
      }
      if (state.confirmStatus === 409) {
        return Response.json({ error: { code: 'conflict', message: '' } }, { status: 409 });
      }
      state.due = false;
      return new Response(null, { status: 204 });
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
