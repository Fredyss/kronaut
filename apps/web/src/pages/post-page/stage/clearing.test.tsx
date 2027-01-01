// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { destinationOf, docOf, openPage, WS, waitingPost } from '../testing.tsx';

afterEach(cleanup);

const DATE = 'The video file will be deleted on Jan 14, 2030.';

function video(id: string) {
  return {
    id,
    kind: 'video',
    original: 'stored',
    width: 1080,
    height: 1920,
    durationMs: 6000,
    previewUrl: null,
    playUrl: null,
    kept: false,
    clearsOn: '2030-01-14T10:00:00.000Z' as string | null,
  };
}

function itemOf(text: string, ...ids: readonly string[]) {
  const media = ids.map((mediaId, position) => ({ mediaId, position, altText: null }));
  return { position: 0, role: 'main', doc: docOf(text), media };
}

function mount(post: object, role = 'contributor') {
  const files = new Map(['vid_1', 'vid_2'].map((id) => [id, video(id)]));
  return openPage('/posts/post_1', ({ method, path }) => {
    const keeps = path.endsWith('/keep') && method === 'POST';
    if (keeps) files.set('vid_1', { ...video('vid_1'), kept: true, clearsOn: null });
    return {
      '/v1/me': {
        user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: false }],
      },
      [`${WS}/posts`]: { items: [], truncated: false },
      [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
        publishSummary: 'completed_all',
        approval: null,
        ...post,
      }),
      [`${WS}/media/vid_1`]: files.get('vid_1'),
      [`${WS}/media/vid_1/keep`]: files.get('vid_1'),
      [`${WS}/media/vid_2`]: files.get('vid_2'),
    };
  });
}

warmUp(async () => {
  mount({ items: [itemOf('Main text', 'vid_1')] });
  await screen.findByText(DATE, {}, COLD);
});

describe('a published post whose video is going to be deleted', () => {
  it('names the day, offers "Keep" beside the download, and shows what the server says then', async () => {
    const { writes } = mount({ items: [itemOf('Main text', 'vid_1')] });
    await screen.findByText(DATE);
    expect(screen.getByRole('button', { name: 'Download' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    await screen.findByText(/^This video file is kept/);
    expect(screen.getByRole('button', { name: "Don't keep" })).toBeDefined();
    expect(writes().map(({ path }) => path)).toEqual([`${WS}/media/vid_1/keep`]);
  });

  it('says which video each button is for', async () => {
    mount({ items: [itemOf('Main text', 'vid_1', 'vid_2')] });
    const buttons = await screen.findAllByRole('button', { name: 'Keep' });
    const described = buttons.map((button) =>
      (button.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent),
    );
    expect(described).toEqual([
      ['Video 1 · No alt text', DATE],
      ['Video 2 · No alt text', DATE],
    ]);
  });

  it('names only the day to a viewer', async () => {
    mount({ items: [itemOf('Main text', 'vid_1')] }, 'viewer');
    await screen.findByText(DATE);
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
  });

  it.each([
    ['contributor', 1],
    ['viewer', 0],
  ])('does the same for the own version of a channel: %s', async (role, keeps) => {
    mount(
      {
        destinations: [destinationOf('dest_1', 'bluesky', { state: 'published', variant: 0 })],
        variants: [{ items: [itemOf('Own text', 'vid_2')] }],
      },
      role,
    );
    const summary = await screen.findByText('Text customized for this channel');
    const own = within(summary.parentElement as HTMLElement);
    await own.findByText(DATE);
    expect(own.queryAllByRole('button', { name: 'Keep', hidden: true })).toHaveLength(keeps);
  });
});
