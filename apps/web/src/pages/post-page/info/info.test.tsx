// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"disableIframePageLoading":true}}
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { BOUND } from '../queue/testing.tsx';
import {
  channelOf,
  destinationOf,
  docOf,
  openPage,
  requestOf,
  WS,
  waitingPost,
} from '../testing.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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

const FACT = 'The stored file of an image or video is damaged or missing.';
const COPY =
  /missing\. Choose Duplicate on the page of this post, .* and save the copy\. .* If it's another file, use the copy/;
const ANY_DRAFT =
  /missing\. If you still have the file, add it to any draft .* aren't sent again\.$/;
const LIVE = { publishedAt: '2026-10-24T08:00:05.000Z' };
const FAILED = { state: 'failed', stateReason: 'media_damaged', lastErrorCode: 'media_damaged' };
const PART = { ...FAILED, ...LIVE, stateReason: 'thread_incomplete' };
const CANCELED = { ...FAILED, state: 'canceled', stateReason: 'user_canceled' };
const PUBLISHED = { state: 'published', ...LIVE };

interface MountedPost {
  readonly media?: Promise<unknown>;
  readonly channels?: readonly object[];
  readonly [field: string]: unknown;
}

function mountFailed(
  role: string,
  destinations: readonly object[],
  { media, channels = [], ...content }: MountedPost = {},
) {
  const me = {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: false }],
  };
  const accounts = destinations.map((_, index) =>
    channelOf('bluesky', { id: `acct_${index}`, ...channels[index] }),
  );
  return openPage('/posts/post_1', () => ({
    '/v1/me': me,
    [`${WS}/channels`]: { items: accounts },
    [`${WS}/media/img_1`]: media,
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
      publishSummary: 'failed',
      approval: null,
      destinations: destinations.map((extra, index) =>
        destinationOf(`dest_${index}`, 'bluesky', { accountId: `acct_${index}`, ...extra }),
      ),
      ...content,
    }),
  }));
}

describe('a channel that failed on its file', () => {
  it.each([
    ['nothing is live', 'owner', [FAILED], COPY, ['Duplicate']],
    ['nothing is live', 'contributor', [FAILED], COPY, ['Duplicate']],
    ['nothing is live', 'viewer', [FAILED], FACT, []],
    ['its main post is live', 'editor', [PART], ANY_DRAFT, ['Duplicate', 'Delete']],
    ['its main post is live', 'viewer', [PART], FACT, []],
    ['another channel is live', 'editor', [PUBLISHED, FAILED], COPY, ['Duplicate', 'Delete']],
    ['it was canceled', 'editor', [CANCELED], /Add the image or video again to publish/, ['Edit']],
    ['it was canceled', 'viewer', [CANCELED], FACT, []],
    ['its rest was canceled', 'editor', [{ ...CANCELED, ...LIVE }], FACT, ['Duplicate', 'Delete']],
    [
      'it was canceled beside a live one',
      'admin',
      [PUBLISHED, CANCELED],
      FACT,
      ['Duplicate', 'Delete'],
    ],
  ])('names a way out that the page has when %s, for the role %s', async (...row) => {
    const [, role, destinations, text, buttons] = row;
    mountFailed(role, destinations);
    expect((await screen.findByText(new RegExp(`^${FACT}`))).textContent).toMatch(text);
    if (text === FACT) expect(screen.getByText(FACT)).toBeDefined();
    for (const name of buttons) {
      expect(await screen.findByRole(name === 'Edit' ? 'link' : 'button', { name })).toBeDefined();
    }
    const shown = ['Edit', 'Duplicate', 'Delete'].filter(
      (name) =>
        screen.queryByRole('button', { name }) !== null ||
        screen.queryByRole('link', { name }) !== null,
    );
    expect(shown).toEqual(buttons);
  });

  const IMAGE = { mediaId: 'img_1', altText: null, position: 0 };
  const REPLY = { ...waitingPost('post_1', 'A reply').items[0], position: 1, role: 'thread' };
  const BOLD = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Main', marks: [{ type: 'bold' }] }] },
    ],
  };
  const [MAIN] = waitingPost('post_1', 'Main text').items;

  it.each([
    ['its reply has media', { items: [MAIN, { ...REPLY, media: [IMAGE] }] }],
    [
      'a version’s reply has media',
      { variants: [{ items: [MAIN, { ...REPLY, media: [IMAGE] }] }] },
    ],
    ['its text has a format', { items: [{ ...MAIN, doc: BOLD }] }],
    ['its image is gone', { items: [{ ...MAIN, media: [IMAGE] }] }],
  ])('names any draft when the composer can’t open a copy, because %s', async (_, content) => {
    mountFailed('editor', [FAILED], content);
    await screen.findByText(ANY_DRAFT);
    expect(screen.queryByText(COPY)).toBeNull();
  });

  it('names the copy at once, before its media are loaded', async () => {
    const never = new Promise(() => {});
    const needsImage = { ...FAILED, provider: 'instagram', publishType: 'image' };
    mountFailed('editor', [needsImage], {
      items: [{ ...MAIN, media: [IMAGE] }],
      media: never,
      channels: [channelOf('instagram', { id: 'acct_0' })],
    });
    expect(await screen.findByText(COPY)).toBeDefined();
  });

  const EXPIRED = { status: 'needs_reauth' };

  it.each([
    ['another one needs a new sign-in', [FAILED, {}], [{}, EXPIRED]],
    ['a live one needs a new sign-in', [PUBLISHED, FAILED], [EXPIRED, {}]],
    ['a canceled one needs a new sign-in', [CANCELED, FAILED], [EXPIRED, {}]],
    ['one is gone', [FAILED, { accountId: 'acct_gone' }], []],
    ['one is there twice', [FAILED, { accountId: 'acct_0' }], []],
    ['one takes no such post any more', [FAILED, { publishType: 'story' }], []],
  ])('names any draft when a copy can’t open for its channels, because %s', async (...row) => {
    const [, destinations, channels] = row;
    mountFailed('editor', destinations, { channels });
    await screen.findByText(ANY_DRAFT);
    expect(screen.queryByText(COPY)).toBeNull();
  });

  it('knows a channel that isn’t active before the media are loaded', async () => {
    const never = new Promise(() => {});
    const items = [{ ...MAIN, media: [IMAGE] }];
    mountFailed('editor', [FAILED, {}], { items, media: never, channels: [{}, EXPIRED] });
    expect(await screen.findByText(ANY_DRAFT)).toBeDefined();
  });

  it('opens the copy with the button', async () => {
    const { writes } = mountFailed('contributor', [FAILED]);
    fireEvent.click(await screen.findByRole('button', { name: 'Duplicate' }));
    await waitFor(() =>
      expect(writes().map(({ path }) => path)).toEqual([`${WS}/posts/post_1/duplicate`]),
    );
  });
});

it('offers no copy of a draft without a channel, which the composer can’t open', async () => {
  mountFailed('editor', [], { publishSummary: 'draft' });
  await screen.findByRole('article', {}, COLD);
  await screen.findByRole('combobox', { name: 'Add a tag' }, COLD);
  expect(screen.queryByRole('button', { name: 'Duplicate' })).toBeNull();
});

it('shows the note on the file when a channel failed on it after the page had read it as good', async () => {
  const media = [{ mediaId: 'img_1', position: 0, altText: 'A lamp' }];
  const file = { id: 'img_1', kind: 'image', width: 1, height: 1, playUrl: null, previewUrl: null };
  let reads = 0;
  openPage('/posts/post_1', ({ path }) => {
    if (path === `${WS}/media/img_1`) reads += 1;
    return {
      [`${WS}/posts`]: { items: [], truncated: false },
      [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
        publishSummary: 'failed',
        approval: null,
        items: [{ position: 0, role: 'main', doc: docOf('Main text'), media }],
        destinations: [destinationOf('dest_1', 'bluesky', FAILED)],
      }),
      [`${WS}/media/img_1`]: { ...file, original: reads > 1 ? 'damaged' : 'stored' },
    };
  });
  expect((await screen.findAllByText('File damaged or missing')).length).toBeGreaterThan(0);
  expect(reads).toBe(2);
});

it('drops the note and the line under "Checked" when the damaged file can be downloaded', async () => {
  vi.stubGlobal('fetch', async () => new Response());
  const media = [{ mediaId: 'img_1', position: 0, altText: 'A lamp' }];
  const issues = [{ path: 'items.0.media.0', code: 'media_damaged' }];
  let good = false;
  openPage('/posts/post_1', ({ path }) => {
    if (path.endsWith('/download')) good = true;
    const file = { id: 'img_1', kind: 'image', width: 1, height: 1, playUrl: null };
    return {
      [`${WS}/posts`]: { items: [], truncated: false },
      [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
        items: [{ position: 0, role: 'main', doc: docOf('Main text'), media }],
      }),
      [`${WS}/posts/post_1/approval-requests`]: { items: [requestOf('post_1')] },
      [`${WS}/posts/post_1/preflight`]: { issues: good ? [] : issues, destinations: [] },
      [`${WS}/media/img_1`]: { ...file, original: good ? 'stored' : 'damaged', previewUrl: null },
      [`${WS}/media/img_1/download`]: { url: 'https://media.test/img_1' },
    };
  });
  const line = 'The stored file of an image or video is damaged or missing.';
  await screen.findByText(new RegExp(`^${line}`));
  fireEvent.click(await screen.findByRole('button', { name: /Download/ }));
  await screen.findByText('Text, media and settings fit every network');
  await waitFor(() => expect(screen.queryAllByText('File damaged or missing')).toHaveLength(0));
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
