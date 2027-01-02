// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { BOUND } from '../queue/testing.tsx';
import { channelOf, destinationOf, openPage, requestOf, WS, waitingPost } from '../testing.tsx';

afterEach(cleanup);

const NONE = 'Not scheduled';

function mountApproved(version: number) {
  const approval = { requestId: 'req_post_1', state: 'approved', postVersion: 4, resolvedAt: null };
  const request = requestOf('post_1', { ...BOUND, state: 'approved' });
  return openPage('/posts/post_1', () => ({
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
      version,
      publishSummary: 'draft',
      approval,
    }),
    [`${WS}/posts/post_1/approval-requests`]: { items: [request] },
  }));
}

warmUp(async () => {
  mountApproved(4);
  await screen.findByRole('article', { name: /Ada bluesky/ }, COLD);
});

function mountLive(state: string) {
  return openPage('/posts/post_1', () => ({
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
      scheduleMode: 'asap',
      publishSummary: 'scheduled',
      approval: null,
      destinations: [
        destinationOf('dest_1', 'bluesky', { state, publishedAt: '2026-10-24T08:00:05.000Z' }),
      ],
    }),
  }));
}

describe('a post whose main post is live', () => {
  it.each(['retry_wait', 'scheduled'])(
    'shows when it went out but no Delete while the rest is %s',
    async (state) => {
      mountLive(state);
      await screen.findByRole('button', { name: 'Duplicate' });
      expect(screen.queryByText('As soon as possible')).toBeNull();
      expect(screen.getAllByText(/^Published/).length).toBeGreaterThan(0);
      expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    },
  );

  it('says that it stays on the network when it is deleted after the rest was canceled', async () => {
    mountLive('canceled');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(await screen.findByText(/It stays live on 1 channel/)).toBeDefined();
  });
});

it('names a channel without a name by its network, once', async () => {
  const { queryClient } = openPage('/posts/post_1', () => ({
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text'),
    [`${WS}/posts/post_1/approval-requests`]: { items: [requestOf('post_1')] },
    [`${WS}/channels`]: { items: [channelOf('bluesky', { displayName: '', handle: null })] },
  }));
  await screen.findByRole('article', { name: /Bluesky/ });
  await waitFor(() =>
    expect(queryClient.getQueryData(['channels', 'ws_1'])).toMatchObject([
      { displayName: 'Bluesky' },
    ]),
  );
  const rows = screen.getAllByRole('listitem').filter((row) => /^Bluesky/.test(row.textContent));
  expect(rows).toHaveLength(1);
  expect(rows[0]?.textContent).not.toContain('BlueskyBluesky');
});

describe('the time of an approved post', () => {
  it('is the approved one while the post is unchanged', async () => {
    mountApproved(4);
    await screen.findByRole('button', { name: 'Schedule as approved' });
    expect(screen.queryByText(NONE)).toBeNull();
  });

  it('is gone once the post was unscheduled', async () => {
    mountApproved(5);
    await screen.findByRole('button', { name: 'Schedule as approved' });
    expect(screen.getByText(NONE)).toBeDefined();
  });
});
