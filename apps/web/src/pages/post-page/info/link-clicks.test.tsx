// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { destinationOf, openPage, WS, waitingPost } from '../testing.tsx';

afterEach(cleanup);

const LONG = 'https://example.com/a';
const CLICKS = `${WS}/posts/post_1/short-links/clicks`;

function mount(role: string, state: string) {
  const link = { longUrl: LONG, shortUrl: 'https://dub.sh/a', state: 'ready', error: null };
  const destination = { destinationId: 'dest_1', channelId: 'acct_bluesky' };
  return openPage('/posts/post_1', () => ({
    '/v1/me': {
      user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
      workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: false }],
    },
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
      publishSummary: state === 'published' ? 'completed_all' : 'scheduled',
      approval: null,
      destinations: [
        destinationOf('dest_1', 'bluesky', {
          state,
          publishedAt: state === 'scheduled' ? null : '2026-12-23T09:00:00.000Z',
        }),
      ],
    }),
    [`${WS}/posts/post_1/short-links`]: {
      destinations: [{ ...destination, shorten: true, links: [link] }],
    },
    [CLICKS]: {
      links: [
        {
          destinationId: 'dest_1',
          longUrl: LONG,
          shortUrl: 'https://dub.sh/a',
          clicks: 1,
          readAt: '2026-12-23T10:00:00.000Z',
        },
      ],
    },
  }));
}

warmUp(async () => {
  mount('owner', 'published');
  await screen.findByText('1 click', {}, COLD);
});

describe('the clicks of a short link', () => {
  it('stand under the link once the post is published', async () => {
    mount('viewer', 'published');
    expect(await screen.findByText('1 click')).toBeDefined();
  });

  it('stand there too while a later part of the live post waits', async () => {
    mount('viewer', 'retry_wait');
    expect(await screen.findByText('1 click')).toBeDefined();
  });

  it.each([
    ['client', 'published'],
    ['owner', 'scheduled'],
  ])('are not asked for as %s on a %s post', async (role, state) => {
    const { calls } = mount(role, state);
    await screen.findByRole('link', { name: 'https://dub.sh/a' });
    expect(calls.some((call) => call.path === CLICKS)).toBe(false);
  });
});
