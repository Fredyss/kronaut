// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Temporal } from 'temporal-polyfill';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, channel, warmUp } from '../../composer/compose/testing.tsx';

vi.mock('./time.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./time.ts')>()),
  today: () => Temporal.PlainDate.from('2026-10-01'),
  currentInstant: () => Temporal.Instant.from('2026-10-01T10:00:00Z'),
}));

vi.mock('../../base/locale/browser.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../base/locale/browser.ts')>()),
  browserTimeZone: () => 'Europe/Bratislava',
  browserLanguage: () => 'en-US',
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const AT = '2026-10-13T07:30:00.000Z';

const DONE = {
  channel: true,
  apiKey: true,
  agentDraft: true,
  agentApproved: true,
  agentPublished: true,
};

const BLUESKY = channel('acct_a', 'bluesky', 'Ada on Bluesky');
const THREADS = channel('acct_b', 'threads', 'Ada on Threads');
const CHANNELS = [BLUESKY, THREADS];

function destination(id: string, provider: string, state: string, scheduledAt: string | null = AT) {
  return {
    id,
    accountId: `acct_${id}`,
    provider,
    publishType: 'post',
    state,
    scheduledAt,
    publishedAt: null,
    remoteUrl: null,
    lastErrorCode: null,
    customized: false,
    standingApprovalId: null,
  };
}

function post(destinations: object[], overrides: object = {}) {
  return {
    id: 'post_1',
    version: 3,
    title: null,
    publishSummary: 'scheduled',
    tags: [],
    scheduleMode: 'instant',
    scheduleLocal: '2026-10-13T09:30:00',
    scheduleTz: 'Europe/Bratislava',
    updatedAt: '2026-10-01T08:00:00.000Z',
    excerpt: 'Hello cards',
    mediaCount: 0,
    thumbnail: null,
    approvalRequest: null,
    destinations,
    ...overrides,
  };
}

const ASKED = { scheduleLocal: '2026-10-13T09:30:00', scheduleTz: 'Europe/Bratislava' };
const NO_TIME = { scheduleLocal: null, scheduleTz: null };

function unscheduled(
  publishSummary: string,
  approvalRequest: object | null,
  overrides: object = {},
) {
  return post(
    [destination('a', 'bluesky', 'draft', null), destination('b', 'threads', 'draft', null)],
    { publishSummary, approvalRequest, ...overrides },
  );
}

const WAITING = unscheduled('in_review', { state: 'open', ...ASKED });
const APPROVED = unscheduled('draft', { state: 'approved', ...ASKED });

interface Served {
  readonly date?: string;
  readonly ranged?: readonly object[];
  readonly drafts?: readonly object[];
  readonly channels?: readonly object[];
}

function mount(
  view: string,
  { ranged = [], drafts = [], channels = CHANNELS, date = '2026-10-14' }: Served,
) {
  const queries: URLSearchParams[] = [];
  const moves: unknown[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const sent = input as Request;
      const { pathname, searchParams } = new URL(sent.url);
      if (sent.method !== 'GET') moves.push(await sent.json());
      if (pathname === '/v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
        });
      }
      if (pathname === '/v1/workspaces/ws_1/onboarding') return Response.json(DONE);
      if (pathname === '/v1/workspaces/ws_1/channels') return Response.json({ items: channels });
      if (pathname === '/v1/workspaces/ws_1/posts') {
        queries.push(searchParams);
        const items = searchParams.has('from') ? ranged : drafts;
        return Response.json({ items, truncated: false });
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const history = createMemoryHistory({ initialEntries: [`/?view=${view}&date=${date}`] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { queries, moves, router };
}

const card = () => screen.findByRole('link', { name: /Hello cards/ }, COLD);

const label = async () => (await card()).getAttribute('aria-label');

warmUp(async () => {
  mount('week', { ranged: [post([destination('a', 'bluesky', 'scheduled')])] });
  await card();
});

describe('a post with one channel scheduled and another waiting', () => {
  const split = (waitsAt: string) =>
    post(
      [destination('a', 'bluesky', 'scheduled', AT), destination('b', 'threads', 'draft', null)],
      {
        scheduleLocal: waitsAt,
        approvalRequest: { state: 'open', ...ASKED, scheduleLocal: waitsAt },
      },
    );
  const press = (link: HTMLElement) =>
    fireEvent.keyDown(link, { key: 'ArrowRight', shiftKey: true });
  const cards = () => screen.findAllByRole('link', { name: /Hello cards/ }, COLD);

  it('moves only the card of the scheduled channel, from its own day', async () => {
    const { moves } = mount('week', { ranged: [split('2026-10-14T09:30:00')] });
    const [scheduled, waiting] = await cards();
    if (scheduled === undefined || waiting === undefined) throw new Error('expected two cards');
    expect(waiting.getAttribute('aria-describedby')).toBeNull();
    press(waiting);
    expect(moves).toEqual([]);
    press(scheduled);
    await waitFor(() => expect(moves).toHaveLength(1));
    expect(moves[0]).toMatchObject({ scheduleLocal: '2026-10-14T09:30:00' });
  });

  it('is one card when both stand at the same time', async () => {
    mount('week', { ranged: [split('2026-10-13T09:30:00')] });
    expect(await cards()).toHaveLength(1);
  });
});

it('calls a channel without a name by its network, once', async () => {
  mount('week', {
    ranged: [post([destination('b', 'threads', 'scheduled')])],
    channels: [BLUESKY, { ...THREADS, displayName: '', handle: null }],
  });
  expect(await label()).toMatch(/^[^,]+, Threads, Scheduled: Hello cards$/);
  const names = (await screen.findAllByRole('link', { name: /^Threads/ })).map((link) =>
    link.getAttribute('aria-label'),
  );
  expect(names).toEqual(['Threads']);
});

it.each([
  ['without a name', '', 1],
  ['called like its network', 'Threads', 1],
  ['with a name of its own', 'Ada', 2],
])('shows a channel %s on a wide card', async (_, displayName, texts) => {
  mount('day', {
    date: '2026-10-13',
    ranged: [post([destination('b', 'threads', 'scheduled')])],
    channels: [BLUESKY, { ...THREADS, displayName, handle: null }],
  });
  const text = await screen.findByText('Hello cards', {}, COLD);
  const shown = within(text.parentElement as HTMLElement).getAllByText(/^(Threads|Ada)$/);
  expect(shown).toHaveLength(texts);
});

describe('the state on a card', () => {
  it('says in the week view that the rest of a live post is scheduled', async () => {
    const live = {
      ...destination('a', 'bluesky', 'scheduled'),
      publishedAt: AT,
      nextPartAt: '2026-10-14T07:30:00.000Z',
    };
    mount('week', { ranged: [post([live])] });
    expect(within(await card()).getByText('Live, next part to come')).toBeDefined();
  });

  it('shows a post that waits for approval at the time it asks for', async () => {
    const { queries } = mount('week', { ranged: [WAITING] });
    const waiting = await card();
    expect(queries.find((query) => query.has('from'))?.get('waiting')).toBe('true');
    expect(waiting.closest('[data-day]')?.getAttribute('data-day')).toBe('2026-10-13');
    expect(within(waiting).getByText('Waiting')).toBeDefined();
    await waitFor(async () =>
      expect(await label()).toMatch(
        /^9:30\sAM GMT\+2, Ada on Bluesky on Bluesky and Ada on Threads on Threads, Waiting for approval: Hello cards/,
      ),
    );
  });

  it.each(['week', 'month', 'day'])(
    'keeps an approved post that nobody scheduled at the time it was approved for: %s',
    async (view) => {
      const { queries } = mount(view, { ranged: [APPROVED], date: '2026-10-13' });
      const kept = await card();
      expect(queries.find((query) => query.has('from'))?.get('waiting')).toBe('true');
      expect(kept.querySelector('time')?.getAttribute('datetime')).toBe('2026-10-13T07:30:00Z');
      expect(kept.getAttribute('aria-label')).toMatch(/9:30.*, Approved, not scheduled: Hello/);
      expect(kept.querySelector('.bg-waiting')).not.toBeNull();
      const words = within(kept).queryByText('Approved, not scheduled');
      expect(words === null).toBe(view === 'month');
    },
  );

  it('shows channels with a time of their own apart from those that still wait', async () => {
    const early = '2026-10-12T07:30:00.000Z';
    const split = post(
      [destination('a', 'bluesky', 'scheduled', early), destination('b', 'threads', 'draft', null)],
      { approvalRequest: { state: 'open', ...ASKED } },
    );
    mount('week', { ranged: [split] });
    const cards = await screen.findAllByRole('link', { name: /Hello cards/ });
    expect(
      cards.map((link) => [
        link.closest('[data-day]')?.getAttribute('data-day'),
        /Scheduled|Waiting for approval/.exec(link.getAttribute('aria-label') ?? '')?.[0],
      ]),
    ).toEqual([
      ['2026-10-12', 'Scheduled'],
      ['2026-10-13', 'Waiting for approval'],
    ]);
  });

  it('leaves the state to the green dot when a post is scheduled', async () => {
    mount('week', { ranged: [post([destination('a', 'bluesky', 'scheduled')])] });
    const scheduled = await card();
    expect(within(scheduled).queryByText('Scheduled')).toBeNull();
    expect(scheduled.getAttribute('aria-label')).toContain('Scheduled');
    expect(scheduled.querySelector('.bg-approved')).not.toBeNull();
  });

  it('shows the state that needs a person first and names each one', async () => {
    mount('week', {
      ranged: [
        post([destination('a', 'bluesky', 'published'), destination('b', 'threads', 'failed')]),
      ],
    });
    const mixed = await card();
    expect(within(mixed).getByText('Failed')).toBeDefined();
    expect(mixed.querySelector('.bg-destructive')).not.toBeNull();
    expect(await label()).toMatch(/Bluesky.*Published.*Threads.*Failed/);
  });

  it('warns on a scheduled post whose channel has to be reconnected', async () => {
    mount('week', {
      ranged: [post([destination('a', 'bluesky', 'scheduled')])],
      channels: [{ ...BLUESKY, status: 'needs_reauth' }, THREADS],
    });
    const warned = await card();
    expect(await within(warned).findByText('Needs reconnecting')).toBeDefined();
    expect(warned.querySelector('.bg-approved')).toBeNull();
  });
});

describe('the photo on a card', () => {
  const pictured = (thumbnail: object) =>
    post([destination('a', 'bluesky', 'scheduled')], { mediaCount: 1, thumbnail });

  it('shows the first image and falls back to the text when it does not load', async () => {
    const url = 'http://media.test/one.jpg';
    mount('week', { ranged: [pictured({ kind: 'image', url, durationMs: null })] });
    const shown = await card();
    const image = shown.querySelector('img');
    if (image === null) throw new Error('no image');
    expect(image.getAttribute('src')).toBe(url);
    expect(image.getAttribute('alt')).toBe('');
    fireEvent.error(image);
    expect(shown.querySelector('img')).toBeNull();
    expect(within(shown).getByText('Hello cards')).toBeDefined();
  });

  it('shows how long a video is', async () => {
    const url = 'http://media.test/poster.jpg';
    mount('week', { ranged: [pictured({ kind: 'video', url, durationMs: 65_000 })] });
    expect(within(await card()).getByText('01:05')).toBeDefined();
  });

  it.each(['week', 'month'])('says in the %s that a video was deleted', async (view) => {
    const url = 'http://media.test/poster.jpg';
    const gone = { kind: 'video', url, durationMs: 65_000, original: 'cleared' };
    mount(view, { ranged: [pictured(gone)] });
    const shown = await card();
    expect(shown.getAttribute('aria-label')).toContain('Video deleted after publishing');
    expect(within(shown).getByTitle('Video deleted after publishing')).toBeDefined();
    expect(shown.querySelector('img')?.getAttribute('src')).toBe(url);
    expect(within(shown).queryByText('01:05')).toBeNull();
  });
});

describe('the mark in the month', () => {
  const COLOUR = /^(bg|border)-(waiting|approved|destructive|muted-foreground)$/;

  async function shapeOf(state: string, served: object | null = null): Promise<string> {
    mount('month', { ranged: [served ?? post([destination('a', 'bluesky', state)])] });
    const mark = (await card()).querySelector('time')?.previousElementSibling;
    const classes = [...(mark?.classList ?? [])].filter((name) => !COLOUR.test(name));
    cleanup();
    return classes.sort().join(' ');
  }

  it('has a shape of its own for every state that is not fine', async () => {
    const fine = await shapeOf('scheduled');
    expect(await shapeOf('published')).toBe(fine);
    const failed = await shapeOf('failed');
    const waiting = await shapeOf('draft', WAITING);
    const quiet = await shapeOf('publishing');
    expect(new Set([fine, failed, waiting, quiet]).size).toBe(4);
    expect(await shapeOf('draft', APPROVED)).toBe(waiting);
    expect(await shapeOf('awaiting_manual')).toBe(waiting);
    expect(await shapeOf('unconfirmed')).toBe(waiting);
    expect(await shapeOf('blocked')).toBe(failed);
  });
});

describe('the list view', () => {
  it('marks what waits and what was approved but not scheduled among the drafts', async () => {
    const loose = (id: string, excerpt: string, publishSummary: string, state: string | null) =>
      unscheduled(publishSummary, state === null ? null : { state, ...NO_TIME }, {
        id,
        excerpt,
        ...NO_TIME,
      });
    mount('list', {
      drafts: [
        loose('post_1', 'Asked idea', 'in_review', 'open'),
        loose('post_2', 'Approved idea', 'draft', 'approved'),
        loose('post_3', 'Loose idea', 'draft', null),
      ],
    });
    const row = async (name: string) =>
      (await screen.findByRole('link', { name })).closest('li')?.textContent;
    expect(await row('Asked idea')).toContain('Waiting for approval');
    expect(await row('Approved idea')).toContain('Approved, not scheduled');
    expect(await row('Loose idea')).not.toMatch(/approv/i);
  });

  it('lists a waiting post on its day and not again among the drafts', async () => {
    const draft = post([], { id: 'post_2', excerpt: 'Loose idea', scheduleLocal: null });
    mount('list', { ranged: [WAITING], drafts: [WAITING, draft] });
    expect(await screen.findByRole('link', { name: 'Loose idea' })).toBeDefined();
    expect(screen.getAllByRole('link', { name: /Hello cards/ })).toHaveLength(1);
  });

  it('is one of the four views in the switch', async () => {
    const { router } = mount('week', { ranged: [WAITING] });
    await card();
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ view: 'list', date: '2026-10-14' }),
    );
    expect(screen.getByRole('button', { name: 'List' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('channels beside the calendar', () => {
  it('puts a channel with a problem first and says what is wrong', async () => {
    mount('week', { channels: [BLUESKY, { ...THREADS, status: 'needs_reauth' }] });
    const strip = await screen.findByRole('list', { name: 'Channels' });
    const links = await within(strip).findAllByRole('link');
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      'Ada on Threads, Threads, Needs reconnecting',
      'Ada on Bluesky, Bluesky',
    ]);
  });

  it('names a channel without a name by its network, once, in the named list', async () => {
    mount('week', { channels: [{ ...THREADS, displayName: '', handle: null }] });
    fireEvent.click(await screen.findByRole('button', { name: 'Show the channel list' }));
    const panel = screen.getByRole('complementary', { name: 'Channels' });
    const link = await within(panel).findByRole('link', { name: /Threads/ });
    expect(within(link).getAllByText('Threads')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Hide the channel list' }));
  });

  it('opens the named list and remembers it', async () => {
    mount('week', {});
    fireEvent.click(await screen.findByRole('button', { name: 'Show the channel list' }));
    const panel = screen.getByRole('complementary', { name: 'Channels' });
    expect(await within(panel).findByText('Ada on Threads')).toBeDefined();
    expect(within(panel).getByRole('link', { name: 'Add channel' })).toBeDefined();
    cleanup();
    mount('week', {});
    const toggle = await screen.findByRole('button', { name: 'Hide the channel list' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(screen.queryByRole('complementary', { name: 'Channels' })).toBeNull();
  });
});
