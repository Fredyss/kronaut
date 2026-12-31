// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, channel, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const BEST = {
  timezone: 'Europe/Bratislava',
  measure: 'views',
  posts: 31,
  postsNeeded: 20,
  times: [
    {
      days: 'weekdays',
      hour: 18,
      minute: 0,
      posts: 12,
      ratio: 2.1,
      nextAt: '2031-01-14T17:00:00Z',
    },
    { days: 'weekend', hour: 9, minute: 0, posts: 5, ratio: 1.5, nextAt: '2031-01-18T08:00:00Z' },
  ],
};

function mount(bestTimes: unknown, { role = 'owner', status = 'active', insights = true } = {}) {
  const paths: string[] = [];
  const responses: Record<string, unknown> = {
    '/v1/me': {
      user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
      workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
    },
    '/v1/workspaces/ws_1/channels': {
      items: [
        {
          ...channel('acct_1', 'facebook', 'Ada on Facebook'),
          status,
          insights,
          insightsAvailable: true,
        },
      ],
    },
    '/v1/workspaces/ws_1/channels/acct_1/metrics': { followers: [], before: null, bestTimes },
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const path = new URL((input as Request).url).pathname;
      paths.push(path);
      const body = responses[path];
      return body === undefined
        ? Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 })
        : Response.json(body);
    },
  });
  const history = createMemoryHistory({ initialEntries: ['/channels'] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  const asked = () => paths.some((path) => path.endsWith('/metrics'));
  return { asked };
}

const heading = () => screen.findByRole('heading', { name: 'Best times to post' }, COLD);

warmUp(async () => {
  mount(BEST);
  await heading();
});

describe('best times on the Channels page', () => {
  it('says what each time rests on, in the workspace time zone', async () => {
    mount(BEST);
    const section = (await heading()).parentElement as HTMLElement;
    expect(within(section).getAllByRole('listitem')).toHaveLength(2);
    expect(section.textContent).toMatch(
      /Weekdays at 6:00\sPM12 posts, about 2\.1× the views of similar posts at other times/,
    );
    expect(section.textContent).toMatch(/Weekends at 9:00\sAM5 posts, about 1\.5×/);
    expect(section.textContent).toContain('Time zone: Europe/Bratislava');
  });

  it('names engagements where the network reports too few views', async () => {
    mount({ ...BEST, measure: 'engagements' });
    const section = (await heading()).parentElement;
    expect(section?.textContent).toContain(
      'about 2.1× the engagements of similar posts at other times',
    );
  });

  it('says how many posts are needed instead of a time', async () => {
    mount({ ...BEST, posts: 8, times: [] });
    await heading();
    expect(screen.getByText(/^Posts counted so far: 8 of 20 needed\./)).toBeDefined();
  });

  it('says when no time stands out', async () => {
    mount({ ...BEST, posts: 20, times: [] });
    await heading();
    expect(
      screen.getByText(
        /^No time stands out clearly yet in 20 measured posts\. It takes about three months of posts/,
      ),
    ).toBeDefined();
  });

  it('does not tell a channel without insights to wait for posts that never count', async () => {
    const none = { ...BEST, posts: 0, times: [] };
    const { asked } = mount(none, { insights: false });
    await waitFor(() => expect(asked()).toBe(true));
    await screen.findByText('Ada on Facebook');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText('Best times to post')).toBeNull();
    cleanup();
    mount(none);
    expect(await screen.findByText(/^Posts counted so far: 0 of 20 needed/)).toBeDefined();
  });

  it('shows nothing for a network that reports no numbers', async () => {
    const { asked } = mount(null);
    await waitFor(() => expect(asked()).toBe(true));
    expect(screen.queryByText('Best times to post')).toBeNull();
  });

  it('does not ask for a channel that needs reconnecting, or for a role without analytics', async () => {
    const lapsed = mount(BEST, { status: 'needs_reauth' });
    await screen.findByText('Ada on Facebook');
    expect(lapsed.asked()).toBe(false);
    cleanup();
    const client = mount(BEST, { role: 'client' });
    await screen.findByText('Ada on Facebook');
    expect(client.asked()).toBe(false);
  });
});
