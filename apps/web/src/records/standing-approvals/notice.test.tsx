// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import type { Covered } from './covered.ts';
import { StandingNotice } from './notice.tsx';

afterEach(cleanup);

const NOTICE =
  'Scheduled by an API key under a standing approval. If you move, unschedule or cancel it, the key can schedule it again.';

const NAMES: Record<string, string> = { acct_a: 'Ada on Bluesky', acct_b: 'Ada on Threads' };

function live(id: string) {
  return {
    id,
    channelId: 'acct_a',
    grantId: 'grant_1',
    grantedBy: 'usr_1',
    createdAt: '2026-12-01T08:00:00.000Z',
    windowStart: '2026-12-01T08:00:00.000Z',
    windowEnd: '2026-12-31T08:00:00.000Z',
    dailyCap: 5,
    used: 1,
    revokedAt: null,
    revokedBy: null,
  };
}

type ListReply = () => Promise<Response>;

const listOf =
  (ids: readonly string[]): ListReply =>
  async () =>
    Response.json({ items: ids.map(live) });

function mount(covered: readonly Covered[], list: ListReply) {
  const lists = { count: 0 };
  const posts: string[] = [];
  const onRevoked = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname;
      if (path === '/v1/me') {
        const workspaces = [{ id: 'ws_1', name: 'Studio', role: 'viewer', canApprove: false }];
        return Response.json({ user: { id: 'usr_2', displayName: 'Vi' }, workspaces });
      }
      if (request.method === 'POST') {
        posts.push(path);
        return new Response(null, { status: 204 });
      }
      if (path === '/v1/workspaces/ws_1/standing-approvals') {
        lists.count += 1;
        return list();
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <StandingNotice
            workspaceId="ws_1"
            covered={covered}
            channelName={(accountId: string) => NAMES[accountId] ?? accountId}
            onRevoked={onRevoked}
          />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  const settled = () =>
    waitFor(() =>
      expect(
        queryClient
          .getQueryCache()
          .getAll()
          .some((query) => query.state.status === 'pending'),
      ).toBe(false),
    );
  return { container, lists, posts, onRevoked, settled };
}

const A: Covered = { standingApprovalId: 'sa_1', accountId: 'acct_a' };
const B: Covered = { standingApprovalId: 'sa_2', accountId: 'acct_b' };

const labels = () => screen.queryAllByRole('button').map((button) => button.textContent);

describe('StandingNotice', () => {
  it.each<[string, Covered[], string[], (string | null)[]]>([
    ['one live entry', [A], ['sa_1'], ['Revoke standing approval']],
    [
      'two live entries',
      [A, B],
      ['sa_1', 'sa_2'],
      [
        'Revoke standing approval for Ada on Bluesky',
        'Revoke standing approval for Ada on Threads',
      ],
    ],
    ['two covered, one still live', [A, B], ['sa_2', 'sa_9'], ['Revoke standing approval']],
  ])('shows the text and buttons for %s, to a viewer too', async (_, covered, ids, expected) => {
    const { lists } = mount(covered, listOf(ids));
    expect(await screen.findByText(NOTICE)).toBeDefined();
    expect(screen.getAllByText(NOTICE)).toHaveLength(1);
    expect(labels()).toEqual(expected);
    expect(lists.count).toBe(1);
  });

  it.each<[string, ListReply]>([
    ['none of them is live', listOf(['sa_9'])],
    [
      'the list fails',
      async () => Response.json({ error: { code: 'internal', message: '' } }, { status: 500 }),
    ],
  ])('renders nothing when %s', async (_, list) => {
    const { container, lists, settled } = mount([A, B], list);
    await waitFor(() => expect(lists.count).toBe(1));
    await settled();
    expect(container.textContent).toBe('');
    expect(labels()).toEqual([]);
  });

  it('renders nothing while the list loads', async () => {
    const { container, lists } = mount([A], () => new Promise<Response>(() => undefined));
    await waitFor(() => expect(lists.count).toBe(1));
    expect(container.textContent).toBe('');
  });

  it('renders nothing and reads no list when nothing is covered', async () => {
    const { container, lists, settled } = mount([], listOf(['sa_1']));
    await settled();
    expect(container.textContent).toBe('');
    expect(lists.count).toBe(0);
  });

  it('revokes the standing approval of the button clicked and calls onRevoked', async () => {
    const { posts, onRevoked } = mount([A, B], listOf(['sa_1', 'sa_2']));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revoke standing approval for Ada on Threads' }),
    );
    const confirm = screen.getByRole('alertdialog', { name: 'Revoke this standing approval?' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
    await waitFor(() => expect(onRevoked).toHaveBeenCalledTimes(1));
    expect(posts).toEqual(['/v1/workspaces/ws_1/standing-approvals/sa_2/revoke']);
  });
});
