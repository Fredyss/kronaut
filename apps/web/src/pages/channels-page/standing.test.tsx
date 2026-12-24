// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { dismissToast, toast } from '@kronaut/ui';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

afterEach(() => {
  cleanup();
  const last = toast('');
  for (let id = 1; id <= last; id++) dismissToast(id);
});

const BASE = '/v1/workspaces/ws_1';
const WINDOW_END = '2027-01-15T12:00:00.000Z';

function me(role: string) {
  return {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
  };
}

function channel(id: string, displayName: string, brandId: string | null) {
  return {
    id,
    provider: 'bluesky',
    accountKind: 'profile',
    handle: `${id}.bsky.social`,
    displayName,
    profileUrl: null,
    status: 'active',
    statusReason: null,
    accessExpiresAt: null,
    connectedAt: '2026-10-01T08:00:00.000Z',
    lastErrorCode: null,
    signature: null,
    brandId,
  };
}

const CHANNELS = [channel('acct_a', 'Channel A', 'brand_a'), channel('acct_b', 'Channel B', null)];
const BRAND = { id: 'brand_a', name: 'Acme', slug: 'acme', archivedAt: null, channelCount: 1 };

const STANDING = {
  id: 'sa_1',
  channelId: 'acct_a',
  grantId: 'grt_1',
  grantedBy: 'usr_2',
  createdAt: '2026-12-01T08:00:00.000Z',
  windowStart: '2026-12-01T08:00:00.000Z',
  windowEnd: WINDOW_END,
  dailyCap: 3,
  used: 2,
  revokedAt: null,
  revokedBy: null,
};

const ELSEWHERE = { ...STANDING, id: 'sa_2', channelId: 'acct_gone' };

interface Options {
  readonly role?: string;
  readonly revoke?: () => Response;
}

const FIXED: Readonly<Record<string, unknown>> = {
  [`${BASE}/channels`]: { items: CHANNELS },
  [`${BASE}/channels/providers`]: { items: [], connectPaths: {} },
  [`${BASE}/brands`]: { items: [BRAND] },
  [`${BASE}/groups`]: { items: [] },
};

function mount(options: Options = {}) {
  const lists: string[] = [];
  const revokes: { path: string; key: string | null }[] = [];
  let items: unknown[] = [STANDING, ELSEWHERE];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url);
      const path = url.pathname;
      if (path === '/v1/me') return Response.json(me(options.role ?? 'owner'));
      if (FIXED[path] !== undefined) return Response.json(FIXED[path]);
      if (path === `${BASE}/standing-approvals` && request.method === 'GET') {
        lists.push(url.search);
        return Response.json({ items });
      }
      if (request.method === 'POST' && path.startsWith(`${BASE}/standing-approvals/`)) {
        revokes.push({ path, key: request.headers.get('Idempotency-Key') });
        if (options.revoke !== undefined) return options.revoke();
        items = [ELSEWHERE];
        return new Response(null, { status: 204 });
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/channels'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { lists, revokes };
}

function card(name: string): HTMLElement {
  const item = screen.getByText(name).closest('li');
  if (item === null) throw new Error(`no card for ${name}`);
  return item;
}

const UNTIL = `Until ${new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(WINDOW_END))}`;

async function openConfirm() {
  await screen.findByText('API key standing approval');
  fireEvent.click(within(card('Channel A')).getByRole('button', { name: 'Revoke' }));
  return screen.getByRole('alertdialog', { name: 'Revoke this standing approval?' });
}

warmUp(async () => {
  mount();
  await screen.findByText('API key standing approval', {}, COLD);
});

describe('standing approvals on the channels page', () => {
  it("shows a channel's live standing approval with one list request for the page", async () => {
    const { lists } = mount();
    await screen.findByRole('heading', { name: 'Acme' });
    expect(card('Channel B')).toBeDefined();
    await screen.findByText('API key standing approval');
    const a = card('Channel A');
    expect(within(a).getByText(UNTIL)).toBeDefined();
    expect(within(a).getByText('Daily cap 3')).toBeDefined();
    expect(within(a).getByText('2 scheduled so far')).toBeDefined();
    const b = card('Channel B');
    expect(within(b).queryByText('API key standing approval')).toBeNull();
    expect(within(b).queryByRole('button', { name: 'Revoke' })).toBeNull();
    expect(screen.getAllByText('API key standing approval')).toHaveLength(1);
    expect(lists).toEqual(['?live=true']);
  });

  it.each(['viewer', 'editor', 'owner'])('offers Revoke to a %s', async (role) => {
    mount({ role });
    await screen.findByText('API key standing approval');
    const revoke = within(card('Channel A')).getByRole('button', { name: 'Revoke' });
    expect(revoke.getAttribute('type')).toBe('button');
  });

  it('keeps the approval when the confirm is dismissed with Keep', async () => {
    const { revokes } = mount();
    const confirm = await openConfirm();
    expect(within(card('Channel A')).getAllByRole('button', { name: 'Revoke' })).toHaveLength(2);
    fireEvent.click(within(confirm).getByRole('button', { name: 'Keep' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(within(card('Channel A')).getAllByRole('button', { name: 'Revoke' })).toHaveLength(1);
    expect(revokes).toEqual([]);
    expect(screen.getByText('API key standing approval')).toBeDefined();
  });

  it('revokes with a fresh idempotency key, toasts and refetches the list', async () => {
    const { revokes, lists } = mount();
    const confirm = await openConfirm();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
    await screen.findByText('Standing approval revoked.');
    await waitFor(() => expect(screen.queryByText('API key standing approval')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(revokes).toHaveLength(1);
    expect(revokes[0]?.path).toBe(`${BASE}/standing-approvals/sa_1/revoke`);
    expect(revokes[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(lists).toEqual(['?live=true', '?live=true']);
  });

  it.each([
    [403, 'forbidden', 'This request was blocked. Reload the page and try again.'],
    [429, 'rate_limited', 'Too many attempts. Wait a moment and try again.'],
    [500, 'internal', 'Something went wrong. Try again.'],
  ])('toasts a %i revoke failure and keeps the row', async (status, code, message) => {
    const { revokes } = mount({
      revoke: () => Response.json({ error: { code, message: '' } }, { status }),
    });
    const confirm = await openConfirm();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
    expect((await screen.findByRole('alert')).textContent).toContain(message);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(revokes).toHaveLength(1);
    expect(screen.queryByText('Standing approval revoked.')).toBeNull();
    expect(screen.getByText('API key standing approval')).toBeDefined();
  });
});
