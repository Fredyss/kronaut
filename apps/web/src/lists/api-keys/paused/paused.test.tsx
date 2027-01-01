// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ApiClientContext } from '../../../base/api/client.ts';
import { LocaleContext } from '../../../base/locale/context.ts';
import { ApiKeySettingsPage } from '../settings-page.tsx';

afterEach(cleanup);

const STAMP = '2026-12-24T07:00:00.000Z';
const WS = '/v1/workspaces/ws_1';
const REACH = { scopes: ['posts:read'], resourceScope: 'workspace', access: null };

const key = (id: string, name: string, status: string) => ({
  ...REACH,
  id,
  name,
  status,
  kind: 'api_key',
  tokenPrefix: `kro_${id}`,
  rateLimitPerMinute: null,
  sponsorId: 'usr_2',
  sponsorName: 'Bob',
  expiresAt: null,
  revokedAt: null,
  createdAt: STAMP,
});

const agent = {
  ...REACH,
  id: 'grt_chat',
  clientName: 'Chat app',
  paused: true,
  verifiedHost: null,
  redirectHost: 'chat.example.test',
  loopback: false,
  sponsorId: 'usr_1',
  sponsorName: 'Ada',
  connectedAt: STAMP,
  lastUsedAt: null,
};

const approval = (id: string, grantId: string, channelId: string, agentPaused: boolean) => ({
  id,
  grantId,
  channelId,
  paused: true,
  agent: { name: 'Agent', kind: 'oauth', ended: false, paused: agentPaused },
  grantedBy: 'usr_1',
  windowStart: STAMP,
  windowEnd: '2099-01-24T07:00:00.000Z',
  dailyCap: 3,
  createdAt: STAMP,
  revokedAt: null,
  revokedBy: null,
  used: 0,
});

const GETS: Readonly<Record<string, unknown>> = {
  '/v1/me': {
    instanceAdmin: false,
    user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
  },
  [`${WS}/grants`]: {
    items: [
      key('grt_plain', 'Plain', 'active'),
      key('grt_new', 'New', 'active'),
      key('grt_old', 'Old', 'paused'),
    ],
    nextCursor: null,
  },
  [`${WS}/agent-auth/connected`]: { items: [agent] },
  [`${WS}/standing-approvals`]: {
    items: [
      approval('sta_1', 'grt_chat', 'acc_1', true),
      approval('sta_2', 'grt_new', 'acc_2', false),
    ],
  },
  [`${WS}/channels`]: {
    items: [
      { id: 'acc_1', displayName: 'Studio page' },
      { id: 'acc_2', displayName: 'Studio feed' },
    ],
  },
};

const refusal = (code: string) =>
  Response.json(
    { error: { code: 'forbidden', message: '', details: [{ path: 'authorization', code }] } },
    { status: 403 },
  );

function mount(answers: Response[] = [], gets: Readonly<Record<string, unknown>> = {}) {
  const writes: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      const request = raw as Request;
      const { pathname, search } = new URL(request.url);
      if (request.method === 'GET') {
        return Response.json(
          gets[pathname + search] ?? { ...GETS, ...gets }[pathname] ?? { items: [] },
        );
      }
      writes.push(pathname);
      if (pathname.endsWith('/reauthenticate')) {
        return Response.json({ reauthenticatedAt: STAMP });
      }
      return answers.shift() ?? new Response(null, { status: 204 });
    },
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ApiClientContext value={client}>
        <LocaleContext value={{ locale: 'en', choose: () => undefined }}>
          <ApiKeySettingsPage />
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext>
      </ApiClientContext>
    </QueryClientProvider>,
  );
  return writes;
}

it('lists a paused key first and confirms it', async () => {
  const writes = mount();
  const confirm = await screen.findByRole('button', { name: 'Confirm Old' });
  const text = document.body.textContent ?? '';
  expect(text.indexOf('Came back with a backup')).toBeLessThan(text.indexOf('kro_grt_plain'));
  expect(text).toContain('Created by Bob');
  expect(screen.queryByRole('button', { name: 'Confirm New' })).toBeNull();
  fireEvent.click(confirm);
  expect(await screen.findAllByText('Confirmed. It works again.')).not.toHaveLength(0);
  expect(writes).toEqual([`${WS}/grants/grt_old/confirm`]);
});

it('confirms a connected agent, and offers its standing approval only after that', async () => {
  const writes = mount();
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm Chat app' }));
  await waitFor(() => expect(writes).toEqual([`${WS}/agent-auth/connected/grt_chat/confirm`]));
  expect(await screen.findByText('Confirm the agent first.')).toBeDefined();
  expect(screen.queryByRole('button', { name: 'Confirm Studio page' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Confirm Studio feed' })).toBeDefined();
});

it('asks for the password when the sign-in is too old, then sends it again', async () => {
  const writes = mount([refusal('reauth_required')]);
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm Old' }));
  await screen.findByText('Confirming what came back with a backup needs your password.');
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: 'secret words' } });
  fireEvent.submit(screen.getByRole('dialog').querySelector('form') as HTMLFormElement);
  expect(await screen.findAllByText('Confirmed. It works again.')).not.toHaveLength(0);
  const path = `${WS}/grants/grt_old/confirm`;
  expect(writes).toEqual([path, '/v1/auth/reauthenticate', path]);
});

it('says why a standing approval was refused', async () => {
  const writes = mount([refusal('not_approver')]);
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm Studio feed' }));
  expect((await screen.findByRole('alert')).textContent).toContain(
    'owner or admin who may approve',
  );
  expect(writes).toEqual([`${WS}/standing-approvals/sta_2/confirm`]);
});

it.each([
  ['granter', 'can grant a new one'],
  ['policy_needs_more_approvals', 'now asks for more than one approval'],
  ['cannot_schedule', "need a person's consent each time"],
])('names what stands in the way: %s', async (code, text) => {
  const answer = Response.json(
    { error: { code: 'unprocessable', message: '', details: [{ path: 'params', code }] } },
    { status: 422 },
  );
  mount([answer]);
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm Studio feed' }));
  expect((await screen.findByRole('alert')).textContent).toContain(text);
});

it('offers nothing for a standing approval whose agent has ended', async () => {
  const ended = approval('sta_1', 'grt_chat', 'acc_1', true);
  const items = [{ ...ended, agent: { ...ended.agent, ended: true } }];
  mount([], { [`${WS}/standing-approvals`]: { items } });
  await screen.findByRole('button', { name: 'Confirm Chat app' });
  await screen.findByText(/Until/);
  expect(screen.queryByText('Confirm the agent first.')).toBeNull();
});

it('offers nothing for a paused standing approval whose window has ended', async () => {
  const over = { ...approval('sta_2', 'grt_new', 'acc_2', false), windowEnd: STAMP };
  mount([], { [`${WS}/standing-approvals`]: { items: [over] } });
  await screen.findByRole('button', { name: 'Confirm Chat app' });
  await screen.findByText(/Until/);
  expect(screen.queryByRole('button', { name: 'Confirm Studio feed' })).toBeNull();
  const text = document.body.textContent ?? '';
  expect(text.indexOf('kro_grt_plain')).toBeLessThan(text.indexOf('kro_grt_new'));
});

it('loads the page that a paused key waits on', async () => {
  mount([], {
    [`${WS}/grants`]: { items: [key('grt_new', 'New', 'active')], nextCursor: 'next' },
    [`${WS}/grants?cursor=next`]: { items: [key('grt_late', 'Late', 'paused')], nextCursor: null },
    [`${WS}/grants/paused`]: { agents: 2, standingApprovals: 0, webhooks: 0 },
  });
  expect(await screen.findByRole('button', { name: 'Confirm Late' })).toBeDefined();
});

it('loads the page of a confirmed key whose standing approval still waits', async () => {
  mount([], {
    [`${WS}/grants`]: { items: [key('grt_top', 'Top', 'active')], nextCursor: 'next' },
    [`${WS}/grants?cursor=next`]: { items: [key('grt_new', 'New', 'active')], nextCursor: null },
    [`${WS}/grants/paused`]: { agents: 0, standingApprovals: 1, webhooks: 0 },
  });
  expect(await screen.findByRole('button', { name: 'Confirm Studio feed' })).toBeDefined();
});

it('loads no further page for a paused standing approval whose window has ended', async () => {
  const over = { ...approval('sta_2', 'grt_late', 'acc_2', false), windowEnd: STAMP };
  mount([], {
    [`${WS}/grants`]: { items: [key('grt_top', 'Top', 'active')], nextCursor: 'next' },
    [`${WS}/grants?cursor=next`]: { items: [key('grt_late', 'Late', 'active')], nextCursor: null },
    [`${WS}/standing-approvals`]: { items: [over] },
    [`${WS}/grants/paused`]: { agents: 1, standingApprovals: 0, webhooks: 0 },
  });
  await screen.findByRole('button', { name: 'Confirm Chat app' });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(document.body.textContent).toContain('kro_grt_top');
  expect(document.body.textContent).not.toContain('kro_grt_late');
});

it.each([
  ['key', 'New', 'sta_2', () => screen.queryByRole('button', { name: 'Confirm Studio feed' })],
  ['agent', 'Chat app', 'sta_1', () => screen.queryByText('Confirm the agent first.')],
])('stops offering a standing approval once its %s is revoked', async (_, name, id, offer) => {
  const path = `${WS}/standing-approvals`;
  const before = approval('sta_1', 'grt_chat', 'acc_1', true);
  const items = [before, approval('sta_2', 'grt_new', 'acc_2', false)];
  const gets: Record<string, unknown> = { [path]: { items } };
  const writes = mount([], gets);
  await waitFor(() => expect(offer()).not.toBeNull());
  gets[path] = {
    items: items.map((it) => (it.id === id ? { ...it, agent: { ...it.agent, ended: true } } : it)),
  };
  fireEvent.click(await screen.findByRole('button', { name: `Revoke ${name}` }));
  const dialog = within(await screen.findByRole('alertdialog'));
  fireEvent.click(dialog.getByRole('button', { name: 'Revoke' }));
  await waitFor(() => expect(offer()).toBeNull());
  expect(writes).toHaveLength(1);
});
