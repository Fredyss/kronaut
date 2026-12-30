// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { destinationOf, docOf, openPage, WS, waitingPost } from '../testing.tsx';

afterEach(cleanup);

const OBSERVED = '2026-12-23T11:00:00.000Z';
const LATE =
  'YouTube reports watch time 2 to 3 days late. It counts views up to about Dec 20, 2026.';
const LIVE = { state: 'published', publishedAt: '2026-12-20T10:00:00.000Z' };

function mount(
  values: Readonly<Record<string, number | null>>,
  provider = 'youtube',
  readAt: Readonly<Record<string, string>> = {},
) {
  const post = waitingPost('post_1', 'Main text', {
    publishSummary: 'completed',
    approval: null,
    destinations: [destinationOf('dest_1', provider, LIVE)],
    items: [{ position: 0, role: 'main', doc: docOf('Main text'), media: [], delayMinutes: null }],
  });
  const latest = Object.fromEntries(
    Object.entries(values).map(([metric, value]) => [
      metric,
      { value, observedAt: readAt[metric] ?? OBSERVED },
    ]),
  );
  const metrics = {
    destinations: [
      { destinationId: 'dest_1', channelId: `acct_${provider}`, latest, snapshots: [] },
    ],
  };
  return openPage('/posts/post_1', () => ({
    '/v1/me': {
      user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
      workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: false }],
    },
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: post,
    [`${WS}/posts/post_1/approval-requests`]: { items: [] },
    [`${WS}/posts/post_1/metrics`]: metrics,
  }));
}

async function shown(term: string): Promise<string | undefined> {
  const label = await screen.findByText(term, {}, COLD);
  return label.nextElementSibling?.textContent?.replace(/\s/g, ' ');
}

warmUp(async () => {
  mount({ views: 1 });
  await shown('Views');
});

describe('the watch time of a published video', () => {
  it('shows durations, not milliseconds', async () => {
    mount({ views: 1200, watch_ms: 12_300_000, avg_watch_ms: 61_000 });
    expect(await shown('Watch time')).toBe('3 hr 25 min');
    expect(await shown('Average watch time')).toBe('1 min 1 sec');
    expect(await shown('Views')).toBe('1,200');
  });

  it('shows a dash for a time the network did not give, never 0', async () => {
    mount({ avg_watch_ms: null });
    expect(await shown('Average watch time')).toBe('—not reported');
    expect(screen.queryByText('Watch time')).toBeNull();
    expect(screen.queryByText(LATE)).toBeNull();
  });

  it('says up to which day the watch time of YouTube counts', async () => {
    mount({ views: 3, watch_ms: null, avg_watch_ms: 9000 });
    expect(await screen.findByText(LATE)).toBeDefined();
  });

  it('goes by the later of the two reads, since a number is stored only when it changes', async () => {
    const earlier = '2026-12-03T11:00:00.000Z';
    mount({ watch_ms: 60_000, avg_watch_ms: 9000 }, 'youtube', { watch_ms: earlier });
    expect(await screen.findByText(LATE)).toBeDefined();
    cleanup();
    mount({ watch_ms: 60_000, avg_watch_ms: 9000 }, 'youtube', { avg_watch_ms: earlier });
    expect(await screen.findByText(LATE)).toBeDefined();
  });

  it('says nothing of the kind for a network that reports watch time at once', async () => {
    mount({ avg_watch_ms: 8432 }, 'instagram');
    await shown('Average watch time');
    expect(screen.queryByText(/2 to 3 days late/)).toBeNull();
  });
});
