// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import {
  channelOf,
  destinationOf,
  docOf,
  openPage,
  requestOf,
  WS,
  waitingPost,
} from '../testing.tsx';

afterEach(cleanup);

const PREFLIGHT = { postId: 'post_1', version: 4, issues: [], destinations: [] };

function mount(extra: object, answers: Readonly<Record<string, unknown>> = {}) {
  return openPage('/posts/post_1', () => ({
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', extra),
    [`${WS}/posts/post_1/approval-requests`]: { items: [requestOf('post_1')] },
    [`${WS}/posts/post_1/preflight`]: PREFLIGHT,
    ...answers,
  }));
}

function asset(id: string, kind: string, extra: object = {}) {
  return {
    [`${WS}/media/${id}`]: {
      id,
      kind,
      width: 1080,
      height: 1920,
      durationMs: kind === 'video' ? 6000 : null,
      previewUrl: `https://media.test/${id}.jpg`,
      playUrl: kind === 'video' ? `https://media.test/${id}.mp4` : null,
      kept: false,
      clearsOn: null,
      ...extra,
    },
  };
}

function withMedia(...media: readonly (readonly [string, string | null])[]) {
  const pieces = media.map(([mediaId, altText], position) => ({ mediaId, position, altText }));
  return { items: [{ position: 0, role: 'main', doc: docOf('Main text'), media: pieces }] };
}

const CHANNELS = (...items: unknown[]) => ({ [`${WS}/channels`]: { items } });
const article = (name: RegExp) => screen.findByRole('article', { name });

warmUp(async () => {
  mount({});
  await screen.findByRole('article', { name: /Ada bluesky/ }, COLD);
});

describe('post stage', () => {
  it('plays the video and names it by its alt text', async () => {
    const reel = destinationOf('dest_1', 'instagram', { publishType: 'reel' });
    mount(
      { ...withMedia(['vid_1', 'A skater goes home']), destinations: [reel] },
      { ...asset('vid_1', 'video'), ...CHANNELS(channelOf('instagram')) },
    );
    const video = await screen.findByLabelText('A skater goes home');
    expect(video.tagName).toBe('VIDEO');
    expect(video.getAttribute('src')).toBe('https://media.test/vid_1.mp4');
    expect(await screen.findByText('1 video')).toBeDefined();
    expect(screen.queryByText('1 image')).toBeNull();
    expect(screen.getByText('Alt text: A skater goes home')).toBeDefined();
    expect(screen.getByRole('button', { name: /sound/i })).toBeDefined();
    expect(screen.getByRole('slider')).toBeDefined();
  });

  it('shows the cover to whoever approves, and says what each channel does with it', async () => {
    const media = [
      { mediaId: 'vid_1', position: 0, altText: null, cover: { mediaId: 'img_1', atMs: 900 } },
    ];
    const byHand = { publishType: 'reel', deliveryMode: 'reminder' };
    mount(
      {
        items: [{ position: 0, role: 'main', doc: docOf('Main text'), media }],
        destinations: [
          destinationOf('dest_1', 'instagram', { publishType: 'reel' }),
          destinationOf('dest_2', 'threads', { publishType: 'video' }),
          { ...destinationOf('dest_3', 'instagram', byHand), accountId: 'acct_hand' },
        ],
      },
      {
        ...asset('vid_1', 'video'),
        ...asset('img_1', 'image', { original: 'stored' }),
        ...CHANNELS(
          channelOf('instagram'),
          channelOf('threads'),
          channelOf('instagram', { id: 'acct_hand', displayName: 'By hand' }),
        ),
      },
    );
    expect(await screen.findByText('What Instagram shows of it:')).toBeDefined();
    const parts = screen.getAllByRole('img', { name: /^Cover cut to/ });
    expect(parts.map((part) => [part.getAttribute('alt'), part.getAttribute('src')])).toEqual([
      ['Cover cut to 9:16', 'https://media.test/img_1.jpg'],
      ['Cover cut to 1:1', 'https://media.test/img_1.jpg'],
    ]);
    fireEvent.click(screen.getByRole('button', { name: /Threads/ }));
    expect(await screen.findByText('Threads gets the video without this cover.')).toBeDefined();
    expect(screen.getByRole('img', { name: 'Cover' }).getAttribute('src')).toBe(
      'https://media.test/img_1.jpg',
    );
    fireEvent.click(screen.getByRole('button', { name: /By hand/ }));
    expect(await screen.findByText(/^This post is published by hand in Instagram/)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Download: Cover' })).toBeDefined();
  });

  it("shows the cover without a note while the channel isn't known, and says when its address is over", async () => {
    const cover = { mediaId: 'img_1', atMs: 900 };
    const media = [{ mediaId: 'vid_1', position: 0, altText: null, cover }];
    mount(
      {
        items: [{ position: 0, role: 'main', doc: docOf('Main text'), media }],
        destinations: [destinationOf('dest_1', 'instagram', { publishType: 'reel' })],
      },
      { ...asset('vid_1', 'video'), ...asset('img_1', 'image'), ...CHANNELS() },
    );
    expect(await screen.findByRole('img', { name: 'Cover' })).toBeDefined();
    expect(screen.queryByText(/without this cover/)).toBeNull();
    fireEvent.error(screen.getByRole('img', { name: 'Cover' }));
    expect(screen.getByText("This picture can't be shown.")).toBeDefined();
  });

  it('says that the file of a cover is damaged', async () => {
    const media = [
      { mediaId: 'vid_1', position: 0, altText: null, cover: { mediaId: 'img_1', atMs: null } },
    ];
    mount(
      { items: [{ position: 0, role: 'main', doc: docOf('Main text'), media }] },
      {
        ...asset('vid_1', 'video'),
        ...asset('img_1', 'image', { original: 'damaged', previewUrl: null }),
      },
    );
    expect(await screen.findAllByText('File damaged or missing')).toHaveLength(1);
  });

  it('asks for a new address when the one it plays has expired', async () => {
    let reads = 0;
    const path = `${WS}/media/vid_1`;
    const file = asset('vid_1', 'video')[path];
    const page = mount(withMedia(['vid_1', 'A skater']), {
      get [path]() {
        reads += 1;
        return { ...file, playUrl: `https://media.test/vid_1.mp4?read=${reads}` };
      },
    });
    const video = await screen.findByLabelText('A skater');
    const first = video.getAttribute('src');
    const asked = () => page.calls.filter((call) => call.path === path).length;
    const before = asked();
    fireEvent.error(video);
    await waitFor(() => expect(asked()).toBe(before + 1));
    await waitFor(() =>
      expect(screen.getByLabelText('A skater').getAttribute('src')).not.toBe(first),
    );
  });

  it('plays the video the post holds now, also when it was shown before', async () => {
    const reel = destinationOf('dest_1', 'instagram', { publishType: 'reel' });
    let shown = 'vid_1';
    const page = openPage('/posts/post_1', () => ({
      [`${WS}/posts`]: { items: [], truncated: false },
      [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
        ...withMedia([shown, shown]),
        destinations: [reel],
      }),
      [`${WS}/posts/post_1/approval-requests`]: { items: [requestOf('post_1')] },
      [`${WS}/posts/post_1/preflight`]: PREFLIGHT,
      ...asset('vid_1', 'video'),
      ...asset('vid_2', 'video'),
      ...CHANNELS(channelOf('instagram')),
    }));
    const source = async (id: string) => (await screen.findByLabelText(id)).getAttribute('src');
    expect(await source('vid_1')).toBe('https://media.test/vid_1.mp4');
    for (const id of ['vid_2', 'vid_1', 'vid_2']) {
      shown = id;
      await page.queryClient.invalidateQueries();
      expect(await source(id)).toBe(`https://media.test/${id}.mp4`);
    }
  });

  it('says so when the video can no longer play', async () => {
    mount(withMedia(['vid_1', null]), asset('vid_1', 'video', { playUrl: null }));
    expect(await screen.findByText('1 video')).toBeDefined();
    expect(document.querySelector('video')).toBeNull();
    expect(screen.getByText(/can’t be played|can't be played/)).toBeDefined();
  });

  it('shows every image whole, with its alt text or the lack of it', async () => {
    mount(withMedia(['img_1', 'The door'], ['img_2', null]), {
      ...asset('img_1', 'image'),
      ...asset('img_2', 'image'),
    });
    const door = await screen.findByRole('img', { name: 'The door' });
    expect(door.getAttribute('src')).toBe('https://media.test/img_1.jpg');
    expect(door.className).toContain('object-contain');
    expect(screen.getByRole('img', { name: 'Image 2' })).toBeDefined();
    expect(screen.getByText('2 images')).toBeDefined();
    expect(screen.getByText(/Image 1 · Alt text: The door/)).toBeDefined();
    expect(screen.getByText(/Image 2 · No alt text/)).toBeDefined();
  });

  it('leaves out a canceled channel, whose version does not go out', async () => {
    mount(
      {
        destinations: [
          destinationOf('dest_1', 'mastodon', { variant: 0, state: 'canceled' }),
          destinationOf('dest_2', 'bluesky'),
        ],
        variants: [{ items: [{ position: 0, role: 'main', doc: docOf('Own text'), media: [] }] }],
      },
      CHANNELS(channelOf('bluesky'), channelOf('mastodon')),
    );
    expect(within(await article(/Ada bluesky/)).getByText('Main text')).toBeDefined();
    expect(screen.queryByRole('article', { name: /Ada mastodon/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Mastodon/ })).toBeNull();
  });

  it('keeps a canceled channel whose main post is live', async () => {
    mount(
      {
        destinations: [
          destinationOf('dest_1', 'mastodon', {
            state: 'canceled',
            publishedAt: '2026-10-24T08:00:05.000Z',
          }),
          destinationOf('dest_2', 'bluesky'),
        ],
      },
      CHANNELS(channelOf('bluesky'), channelOf('mastodon')),
    );
    expect(await article(/Ada mastodon/)).toBeDefined();
  });

  it("switches to another network's own version and names what follows it", async () => {
    mount(
      {
        destinations: [
          destinationOf('dest_1', 'bluesky'),
          destinationOf('dest_2', 'mastodon', { variant: 0 }),
        ],
        variants: [
          {
            items: [
              { position: 0, role: 'main', doc: docOf('Own text'), media: [] },
              { position: 1, role: 'thread', doc: docOf('Own reply'), media: [] },
            ],
          },
        ],
      },
      CHANNELS(channelOf('bluesky'), channelOf('mastodon')),
    );
    expect(within(await article(/Ada bluesky/)).getByText('Main text')).toBeDefined();
    expect(screen.queryByText('Further down: Reply 1')).toBeNull();
    const networks = screen.getByRole('group', { name: 'Shown as on' });
    const tab = within(networks).getByRole('button', { name: /Mastodon/ });
    expect(tab.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(tab);
    const own = await article(/Ada mastodon/);
    expect(within(own).getByText('Own text')).toBeDefined();
    expect(within(own).getByRole('region', { name: 'Reply 1' }).textContent).toContain('Own reply');
    expect(screen.getByText('Further down: Reply 1')).toBeDefined();
  });
});

describe('what else goes out', () => {
  it('shows the title, visibility, audience and tags of a YouTube video', async () => {
    const settings = {
      title: 'On the way home',
      privacy: 'unlisted',
      madeForKids: false,
      tags: ['surf', 'cold water'],
    };
    mount(
      { destinations: [destinationOf('dest_1', 'youtube', { settings })] },
      CHANNELS(channelOf('youtube')),
    );
    const facts = async (label: string) =>
      (await screen.findByText(label)).nextElementSibling?.textContent;
    expect(await facts('Title')).toBe('On the way home');
    expect(await facts('Visibility')).toBe('Unlisted');
    expect(await facts('Audience')).toBe('Not made for kids');
    expect(await facts('YouTube tags')).toBe('surf, cold water');
  });

  it('shows the board, title and link of a pin', async () => {
    const settings = { boardId: '1', title: 'Winter surf', link: 'https://example.com/surf' };
    const boards = { boardId: [{ value: '1', label: 'Cold water' }] };
    mount(
      { destinations: [destinationOf('dest_1', 'pinterest', { settings })] },
      CHANNELS(channelOf('pinterest', { settingOptions: boards })),
    );
    expect((await screen.findByText('Board')).nextElementSibling?.textContent).toBe('Cold water');
    const link = screen.getByRole('link', { name: 'https://example.com/surf' });
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('makes no link of a YouTube title or tag that is a web address', async () => {
    const settings = { title: 'https://example.com/film', tags: ['https://a.example/x', 'surf'] };
    mount(
      { destinations: [destinationOf('dest_1', 'youtube', { settings })] },
      CHANNELS(channelOf('youtube')),
    );
    expect(await screen.findByText('https://a.example/x, surf')).toBeDefined();
    expect(screen.queryByRole('link', { name: /example/ })).toBeNull();
  });

  it('makes a link of the link of a pin only, not of its title or board', async () => {
    const settings = {
      boardId: 'https://example.com/board',
      title: 'https://example.com/title',
      link: 'https://example.com/surf',
    };
    mount(
      { destinations: [destinationOf('dest_1', 'pinterest', { settings })] },
      CHANNELS(channelOf('pinterest')),
    );
    expect(await screen.findByText('Board')).toBeDefined();
    const links = screen.getAllByRole('link', { name: /example/ });
    expect(links.map((link) => link.textContent)).toEqual(['https://example.com/surf']);
  });
});

describe('checks', () => {
  it('says that the post fits and its channels are connected', async () => {
    mount({});
    expect(await screen.findByText('Text, media and settings fit every network')).toBeDefined();
    expect(screen.getByText('Channels are connected')).toBeDefined();
  });

  it.each([
    ['is good again', [], 'damaged', 'stored', 2],
    ['is still damaged', ['media_damaged'], 'damaged', 'damaged', 1],
    ['was not among those it looked at', [], 'damaged', 'damaged', 2],
    ['got damaged', ['media_damaged'], 'stored', 'damaged', 2],
  ])('agrees with the note beside a file that %s', async (...row) => {
    const [, codes, before, now, reads] = row;
    const path = `${WS}/media/img_1`;
    const issues = codes.map((code) => ({ path: 'items.0.media.0', code }));
    let checked = false;
    const read = Promise.withResolvers<void>();
    const page = mount(withMedia(['img_1', 'A lamp']), {
      get [`${WS}/posts/post_1/preflight`]() {
        return read.promise.then(() => {
          checked = true;
          return { ...PREFLIGHT, issues };
        });
      },
      get [path]() {
        const original = checked ? now : before;
        setTimeout(read.resolve, 50);
        return asset('img_1', 'image', {
          original,
          ...(original === 'damaged' ? { previewUrl: null } : {}),
        })[path];
      },
    });
    await screen.findByText('Channels are connected');
    const asked = () => page.calls.filter((call) => call.path === path).length;
    await waitFor(() => expect(asked()).toBe(reads));
    await waitFor(() =>
      expect(screen.queryAllByText('File damaged or missing').length > 0).toBe(now === 'damaged'),
    );
    expect(asked()).toBe(reads);
  });

  it('shows an issue with its channel, and a channel that lost its connection', async () => {
    const issues = [{ path: 'destinations.0.text', code: 'too_long' }];
    const destinations = [
      { id: 'dest_1', accountId: 'acct_bluesky', provider: 'bluesky', items: [] },
    ];
    mount(
      {},
      {
        ...CHANNELS(channelOf('bluesky', { status: 'needs_reauth' })),
        [`${WS}/posts/post_1/preflight`]: { ...PREFLIGHT, issues, destinations },
      },
    );
    const checked = (await screen.findByText('Checked')).closest('section') as HTMLElement;
    const rows = within(checked).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.textContent?.includes('Ada bluesky'))).toBe(true);
    expect(within(checked).queryByText('Channels are connected')).toBeNull();
  });

  it('leaves out a canceled channel that lost its connection', async () => {
    mount(
      {
        destinations: [
          destinationOf('dest_1', 'mastodon', { state: 'canceled' }),
          destinationOf('dest_2', 'bluesky'),
        ],
      },
      CHANNELS(channelOf('bluesky'), channelOf('mastodon', { status: 'needs_reauth' })),
    );
    const checked = (await screen.findByText('Checked')).closest('section') as HTMLElement;
    expect(await within(checked).findByText('Channels are connected')).toBeDefined();
    expect(within(checked).queryByText(/Ada mastodon/)).toBeNull();
  });

  it('does not call a post fine when the check itself failed', async () => {
    mount({}, { [`${WS}/posts/post_1/preflight`]: undefined });
    const checked = await screen.findByText('Checked', {}, COLD);
    await waitFor(() => expect(checked).toBeDefined());
    expect(screen.queryByText('Text, media and settings fit every network')).toBeNull();
  });
});
