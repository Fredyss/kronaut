// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { refreshContract, writeContract } from '../../../base/api/testing.tsx';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { destinationOf, docOf, openPage, WS, waitingPost } from '../testing.tsx';
import { stopOf, useCancelRest } from './cancel-rest.tsx';

afterEach(cleanup);

const LIVE = {
  state: 'retry_wait',
  stateReason: 'part_waiting',
  version: 7,
  publishedAt: '2026-12-23T10:00:00.000Z',
  nextPartAt: '2026-12-23T12:05:00.000Z',
  remoteUrl: 'https://example.test/live',
};
const METRICS = {
  destinationId: 'dest_1',
  channelId: 'acct_dest_1',
  latest: { likes: { value: 42, observedAt: '2026-12-23T11:00:00.000Z' } },
  snapshots: [],
};
const CANCELED = { ...LIVE, state: 'canceled', stateReason: 'user_canceled', nextPartAt: null };

function postOf(destination: object) {
  return waitingPost('post_1', 'Main text', {
    publishSummary: 'in_progress',
    approval: null,
    destinations: [destinationOf('dest_1', 'bluesky', destination)],
    items: [
      { position: 0, role: 'main', doc: docOf('Main text'), media: [], delayMinutes: null },
      { position: 1, role: 'thread', doc: docOf('Later'), media: [], delayMinutes: 125 },
    ],
  });
}

function mount(role = 'owner') {
  let current = postOf(LIVE);
  const cancel = `${WS}/posts/post_1/destinations/dest_1/cancel`;
  return openPage('/posts/post_1', (call) => {
    if (call.path === cancel) current = postOf(CANCELED);
    const me = {
      user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
      workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: false }],
    };
    return {
      '/v1/me': me,
      [`${WS}/posts`]: { items: [], truncated: false },
      [`${WS}/posts/post_1`]: current,
      [`${WS}/posts/post_1/approval-requests`]: { items: [] },
      [cancel]: current,
      [`${WS}/posts/post_1/metrics`]: { destinations: [METRICS] },
    };
  });
}

warmUp(async () => {
  mount();
  await screen.findByRole('button', { name: 'Cancel the rest' }, COLD);
});

describe('a live post with a part that waits', () => {
  it('shows the delay beside the part, and when it goes out', async () => {
    mount();
    const part = await screen.findByRole('region', { name: 'Reply 1' });
    expect(part.textContent?.replace(/\s/g, ' ')).toContain('2 hr 5 min after the part before');
    expect(screen.getByText('Live, next part to come')).toBeDefined();
    expect(screen.getByText(/^Next part /)).toBeDefined();
  });

  it('cancels the rest after a question', async () => {
    const page = mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel the rest' }));
    expect(page.writes()).toEqual([]);
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel the rest' }));
    await waitFor(() => expect(screen.queryByText(/^Next part /)).toBeNull());
    expect(page.writes()).toEqual([
      {
        method: 'POST',
        path: `${WS}/posts/post_1/destinations/dest_1/cancel`,
        body: { expectedVersion: 7 },
      },
    ]);
    expect(screen.queryByRole('button', { name: 'Cancel the rest' })).toBeNull();
  });

  it('shows its results before the last part is out, and after the rest was canceled', async () => {
    mount();
    expect(await screen.findByText('42')).toBeDefined();
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel the rest' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel the rest' }));
    await waitFor(() => expect(screen.queryByText(/^Next part /)).toBeNull());
    expect(screen.getByText('42')).toBeDefined();
  });

  it('offers no cancel to someone who may not cancel', async () => {
    mount('contributor');
    await screen.findByText('Live, next part to come');
    expect(screen.queryByRole('button', { name: 'Cancel the rest' })).toBeNull();
  });
});

describe('stopping a channel that is not live yet', () => {
  const later = destinationOf('dest_2', 'threads', { state: 'scheduled', publishedAt: null });
  const stops = (...destinations: object[]) => {
    const post = { ...postOf(LIVE), destinations } as unknown as Parameters<typeof stopOf>[0];
    return post.destinations.map((destination) => stopOf(post, destination));
  };

  it('is offered while the post is live on another channel, with its own words', async () => {
    const live = destinationOf('dest_1', 'bluesky', LIVE);
    openPage('/posts/post_1', () => ({
      '/v1/me': {
        user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: false }],
      },
      [`${WS}/posts/post_1`]: { ...postOf(LIVE), destinations: [live, later] },
    }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel this channel' }));
    expect(screen.getByRole('alertdialog').textContent).toContain('Other channels stay');
  });

  it('is not offered while the post is live nowhere, or once the channel is stopped', () => {
    const live = destinationOf('dest_1', 'bluesky', LIVE);
    expect(stops(live, later)).toEqual(['rest', 'channel']);
    expect(stops({ ...later, id: 'dest_1' }, later)).toEqual([null, null]);
    expect(stops(live, { ...later, state: 'canceled' })).toEqual(['rest', null]);
    expect(stops(live, { ...later, state: 'publishing' })).toEqual(['rest', null]);
  });
});

const REST = {
  workspaceId: 'ws_1',
  postId: 'post_1',
  destination: destinationOf('dest_1', 'bluesky'),
};

writeContract(() => useCancelRest(REST).mutateAsync, { kind: 'create', input: undefined });

refreshContract(() => useCancelRest(REST).mutateAsync, undefined, ['posts', 'ws_1']);
