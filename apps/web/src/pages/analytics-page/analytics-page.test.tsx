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
  { id: BLUESKY, displayName: 'Studio', provider: 'bluesky', postTypes: [{ id: 'post' }] },
  {
    id: INSTAGRAM,
    displayName: 'Studio',
    provider: 'instagram',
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

const EMPTY: Summary = {
  ...SUMMARY,
  totals: { destinations: 0, metrics: {}, engagements: null, viewed: null },
  days: [],
  channels: [],
};

function mount(path: string, summary: Summary = SUMMARY) {
  const queries: Record<string, string>[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const url = new URL((input as Request).url);
      if (url.pathname === '/v1/me') return Response.json(ME);
      if (url.pathname === '/v1/workspaces/ws_1/channels') {
        return Response.json({ items: CHANNELS });
      }
      if (url.pathname === '/v1/workspaces/ws_1/analytics/summary') {
        queries.push(Object.fromEntries(url.searchParams));
        return Response.json(summary);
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
  expect(trend.getByText(/no network reported this number/)).toBeTruthy();
});

it('says that the filters match nothing instead of that nothing was published', async () => {
  const followed = { ...EMPTY.totals, channelId: BLUESKY, provider: 'bluesky', before: null };
  const followers = [{ day: '2027-01-02', value: 10 }];
  mount('/analytics?type=reel', { ...EMPTY, channels: [{ ...followed, followers }] });
  expect(await screen.findByText('Nothing matches these filters in this period.')).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Published per day' })).toBeNull();
  expect(screen.getByRole('heading', { name: 'Channels' })).toBeTruthy();
});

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
  mount('/analytics', { ...SUMMARY, days });
  expect((await viewsBars()).map((bar) => bar.top)).toEqual([118, Number.NaN, 0]);
});
