// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import type { Summary } from './derive.ts';

afterEach(cleanup);

const BLUESKY = `acct_${'0'.repeat(25)}1`;
const INSTAGRAM = `acct_${'0'.repeat(25)}2`;

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

const CHANNELS = [
  {
    id: BLUESKY,
    displayName: 'Studio',
    provider: 'bluesky',
    handle: 'studio.test',
    postTypes: [{ id: 'post' }],
  },
  {
    id: INSTAGRAM,
    displayName: 'Studio',
    provider: 'instagram',
    handle: 'studio',
    postTypes: [{ id: 'image' }, { id: 'reel' }],
  },
];

const TOTALS = { destinations: 3, metrics: { views: 90 }, engagements: 4, viewed: null };

const SUMMARY: Summary = {
  from: '2027-01-01',
  to: '2027-01-03',
  totals: TOTALS,
  days: [
    { day: '2027-01-01', destinations: 2, engagements: 0, views: null },
    { day: '2027-01-03', destinations: 1, engagements: 4, views: 90 },
  ],
  channels: [{ ...TOTALS, channelId: BLUESKY, provider: 'bluesky', followers: [], before: null }],
  topPosts: [],
};

const TOP_POST: Summary['topPosts'][number] = {
  postId: 'post_1',
  destinationId: 'dest_1',
  channelId: INSTAGRAM,
  publishedAt: '2027-01-01T10:00:00.000Z',
  remoteUrl: null,
  excerpt: 'Hello',
  engagements: 4,
  views: null,
  metrics: {},
};

const EMPTY: Summary = {
  ...SUMMARY,
  totals: { destinations: 0, metrics: {}, engagements: null, viewed: null },
  days: [],
  channels: [],
};

type Answer = (query: Record<string, string>) => Summary | Promise<Summary>;

function mount(path: string, answer: Answer = () => SUMMARY, channels = CHANNELS) {
  const queries: Record<string, string>[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const url = new URL((input as Request).url);
      if (url.pathname === '/v1/me') return Response.json(ME);
      if (url.pathname === '/v1/workspaces/ws_1/channels') {
        return Response.json({ items: channels });
      }
      if (url.pathname === '/v1/workspaces/ws_1/analytics/summary') {
        const query = Object.fromEntries(url.searchParams);
        queries.push(query);
        return Response.json(await answer(query));
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { queries, router };
}

it('asks for one channel and one post type, and keeps both in the URL', async () => {
  const { queries, router } = mount('/analytics');
  const channel = await screen.findByRole('combobox', { name: 'Filter by channel' });
  expect(within(channel).getByRole('option', { name: 'Studio · Instagram' })).toBeTruthy();
  fireEvent.change(channel, { target: { value: INSTAGRAM } });
  await waitFor(() => expect(queries.at(-1)).toMatchObject({ channel: INSTAGRAM }));
  const type = screen.getByRole('combobox', { name: 'Filter by post type' });
  const names = within(type)
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(names).toEqual(['All post types', 'Image', 'Reel']);
  fireEvent.change(type, { target: { value: 'reel' } });
  await waitFor(() =>
    expect(queries.at(-1)).toMatchObject({ channel: INSTAGRAM, publishType: 'reel' }),
  );
  expect(router.state.location.search).toEqual({ channel: INSTAGRAM, type: 'reel' });
});

it('shows an unreported number as missing, never as zero, and says what the grey mark means', async () => {
  mount('/analytics');
  const heading = await screen.findByRole('heading', { name: 'Results by publish day' });
  const trend = within(heading.closest('section') as HTMLElement);
  const rows = trend.getAllByRole('row', { hidden: true }).map((row) => row.textContent);
  expect(rows).toEqual([
    'Published onPublishedViewsEngagements',
    'Jan 1, 20272—not reported0',
    'Jan 3, 20271904',
  ]);
  expect(trend.getByText(/there is no number for it/)).toBeTruthy();
});

it('says that the filters match nothing instead of that nothing was published', async () => {
  const followed = { ...EMPTY.totals, channelId: BLUESKY, provider: 'bluesky', before: null };
  const followers = [{ day: '2027-01-02', value: 10 }];
  mount('/analytics?type=reel', () => ({
    ...EMPTY,
    channels: [{ ...followed, followers }],
  }));
  expect(await screen.findByText('Nothing matches these filters in this period.')).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Published per day' })).toBeNull();
  expect(screen.getByRole('heading', { name: 'Channels' })).toBeTruthy();
});

async function rowsOf(section: string) {
  const heading = await screen.findByRole('heading', { name: section });
  const [, ...rows] = within(heading.closest('section') as HTMLElement).getAllByRole('row');
  return rows.map((row) => row.textContent);
}

async function viewsBars() {
  const plot = await screen.findByRole('img', { name: 'Views' });
  return [...plot.querySelectorAll('path')].map((path) => ({
    top: Number(path.getAttribute('d')?.match(/Q[\d.]+,([\d.]+)/)?.[1] ?? Number.NaN),
    fill: path.getAttribute('class'),
  }));
}

it('draws a grey mark for an unreported number and nothing for a day without posts', async () => {
  mount('/analytics');
  expect(await viewsBars()).toEqual([
    { top: 116, fill: 'fill-muted-foreground' },
    { top: Number.NaN, fill: 'fill-tag-blue' },
    { top: 0, fill: 'fill-tag-blue' },
  ]);
});

it('keeps a bar visible for a small number, and draws none for a reported zero', async () => {
  const day = { destinations: 1, engagements: null };
  const days = [
    { ...day, day: '2027-01-01', views: 1 },
    { ...day, day: '2027-01-02', views: 0 },
    { ...day, day: '2027-01-03', views: 100_000 },
  ];
  mount('/analytics', () => ({ ...SUMMARY, days }));
  expect((await viewsBars()).map((bar) => bar.top)).toEqual([118, Number.NaN, 0]);
});

it('says that nothing was published when no filter is set', async () => {
  mount('/analytics', () => EMPTY);
  expect(await screen.findByText('Nothing was published in this period.')).toBeTruthy();
});

it('keeps the wording of the shown answer while the next one loads', async () => {
  let release = () => {};
  const held = new Promise<Summary>((resolve) => {
    release = () => resolve(SUMMARY);
  });
  mount('/analytics?type=reel', (query) => (query.publishType === undefined ? held : EMPTY));
  const message = 'Nothing matches these filters in this period.';
  await screen.findByText(message);
  const type = await screen.findByRole('combobox', { name: 'Filter by post type' });
  fireEvent.change(type, { target: { value: '' } });
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Loading…'));
  expect(screen.getByText(message)).toBeTruthy();
  release();
  expect(await screen.findByRole('heading', { name: 'Published per day' })).toBeTruthy();
});

it('adds the handle to channels that share a name and a network', async () => {
  const twin = { ...CHANNELS[1], id: `acct_${'0'.repeat(25)}3`, handle: 'studio.two' };
  const rows = SUMMARY.channels.map((row) => ({
    ...row,
    channelId: INSTAGRAM,
    provider: 'instagram',
  }));
  mount('/analytics', () => ({ ...SUMMARY, channels: rows, topPosts: [TOP_POST] }), [
    ...CHANNELS,
    twin as (typeof CHANNELS)[number],
  ]);
  const channel = await screen.findByRole('combobox', { name: 'Filter by channel' });
  const names = within(channel)
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(names).toEqual([
    'All channels',
    'Studio · Bluesky',
    'Studio (studio) · Instagram',
    'Studio (studio.two) · Instagram',
  ]);
  expect(await rowsOf('Channels')).toEqual([expect.stringMatching(/^Studio \(studio\)Instagram/)]);
  expect(await rowsOf('Top posts')).toEqual([expect.stringMatching(/^HelloStudio \(studio\)/)]);
});

it('tells channels apart that are named after their network', async () => {
  const named = ['studio', 'studio.two'].map((handle, at) => ({
    ...CHANNELS[1],
    id: `acct_${'0'.repeat(25)}${at + 4}`,
    displayName: 'Instagram',
    handle,
  }));
  const wiped = { ...CHANNELS[1], displayName: '', handle: null };
  const rows = named.map(({ id }) => ({
    ...TOTALS,
    channelId: id,
    provider: 'instagram',
    followers: [],
    before: null,
  }));
  const summary = { ...SUMMARY, channels: rows } as Summary;
  mount('/analytics', () => summary, [...named, wiped] as unknown as typeof CHANNELS);
  const channel = await screen.findByRole('combobox', { name: 'Filter by channel' });
  const names = within(channel)
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(names).toEqual([
    'All channels',
    'Instagram (studio)',
    'Instagram (studio.two)',
    'Instagram',
  ]);
  for (const name of ['Instagram (studio)', 'Instagram (studio.two)']) {
    expect(screen.getByText(name, { selector: 'td span' }).closest('td')?.textContent).toBe(name);
  }
});

it('names a channel whose profile was purged after its network', async () => {
  const [bluesky, instagram] = CHANNELS;
  const purged = { ...bluesky, displayName: '', handle: null };
  mount('/analytics', () => ({ ...SUMMARY, topPosts: [{ ...TOP_POST, channelId: BLUESKY }] }), [
    purged as unknown as (typeof CHANNELS)[number],
    instagram as (typeof CHANNELS)[number],
  ]);
  const channel = await screen.findByRole('combobox', { name: 'Filter by channel' });
  const names = within(channel)
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(names).toEqual(['All channels', 'Bluesky', 'Studio · Instagram']);
  expect(await rowsOf('Channels')).toEqual([expect.stringMatching(/^Bluesky3/)]);
  expect(await rowsOf('Top posts')).toEqual([expect.stringMatching(/^HelloBluesky/)]);
});

it('reads out the hovered day beside views and engagements', async () => {
  mount('/analytics');
  const plot = await screen.findByRole('img', { name: 'Views' });
  plot.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
  const trend = within(plot.closest('section') as HTMLElement);
  fireEvent.mouseMove(plot, { clientX: 250 });
  const value = (name: string) =>
    trend.getByRole('heading', { name }).nextElementSibling?.textContent;
  expect([value('Views'), value('Engagements')]).toEqual(['90', '4']);
  fireEvent.mouseMove(plot, { clientX: 150 });
  expect(value('Views')).toBe('Nothing published');
  fireEvent.mouseLeave(plot);
  expect(value('Views')).toBe('');
});

it('reads out the hovered day in the published chart', async () => {
  mount('/analytics');
  const plot = await screen.findByRole('img', { name: 'Published per day' });
  plot.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
  fireEvent.mouseMove(plot, { clientX: 50 });
  expect(screen.getByText('Jan 1, 2027: 2 published')).toBeTruthy();
});

it('keeps hidden text inside both scrolling tables, so the page fits a phone', async () => {
  mount('/analytics', () => ({ ...SUMMARY, topPosts: [TOP_POST] }));
  const tables = await Promise.all(
    ['Channels', 'Top posts'].map(async (name) => {
      const heading = await screen.findByRole('heading', { name });
      return within(heading.closest('section') as HTMLElement);
    }),
  );
  for (const table of tables) {
    const [hidden] = table.getAllByText('not reported');
    expect(hidden?.closest('.overflow-x-auto')?.classList.contains('relative')).toBe(true);
  }
});

it('lets a filter with a long channel name shrink to the phone width', async () => {
  mount('/analytics');
  const channel = await screen.findByRole('combobox', { name: 'Filter by channel' });
  expect(channel.classList.contains('max-w-full')).toBe(true);
  expect(channel.parentElement?.classList.contains('min-w-0')).toBe(true);
});
