// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
  closedWorkspaces: [],
};

const SUMMARY_PATH = '/v1/workspaces/ws_1/analytics/summary';

function mount(
  path: string,
  role = 'owner',
  summary: () => Response | Promise<Response> = notFound,
  paused: () => Response = notFound,
) {
  const me = { ...ME, workspaces: [{ ...ME.workspaces[0], role }] };
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const url = new URL((input as Request).url).pathname;
      calls.push(url);
      if (url === '/v1/me') return Response.json(me);
      if (url === '/v1/workspaces/ws_1/needs-action') {
        return Response.json({ items: [], total: 3, truncated: true });
      }
      if (url === '/v1/workspaces/ws_1/grants/paused') return paused();
      if (url === SUMMARY_PATH) return summary();
      return notFound();
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { calls, queryClient };
}

function notFound() {
  return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
}

const ITEMS = [
  'Calendar',
  'Needs action',
  'Comments',
  'Media',
  'Analytics',
  'Channels',
  'Settings',
];

warmUp(async () => {
  mount('/?view=month');
  await screen.findByRole('navigation', { name: 'Main' }, COLD);
  cleanup();
  mount('/channels');
  await screen.findByRole('navigation', { name: 'Main' }, COLD);
});

describe('icon rail', () => {
  it.each([
    ['/?view=month', 'Calendar'],
    ['/channels', 'Channels'],
    ['/settings/account', 'Settings'],
  ])('marks the active item on %s', async (path, active) => {
    mount(path);
    const rail = await screen.findByRole('navigation', { name: 'Main' });
    const links = await within(rail).findAllByRole('link');
    const label = (link: HTMLElement) => link.lastElementChild?.textContent;
    expect(links.map(label)).toEqual(ITEMS);
    const current = links.filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.map(label)).toEqual([active]);
  });

  it('leaves Analytics and Comments out for a client', async () => {
    mount('/channels', 'client');
    const rail = await screen.findByRole('navigation', { name: 'Main' });
    await within(rail).findByRole('link', { name: /3 items need action/ });
    const labels = within(rail)
      .getAllByRole('link')
      .map((link) => link.lastElementChild?.textContent);
    expect(labels).toEqual(ITEMS.filter((item) => item !== 'Analytics' && item !== 'Comments'));
  });

  it('keeps the needs-action badge on the inbox item', async () => {
    mount('/channels');
    const rail = await screen.findByRole('navigation', { name: 'Main' });
    const inbox = await within(rail).findByRole('link', { name: /3 items need action/ });
    expect(inbox.getAttribute('href')).toBe('/inbox');
    expect(inbox.querySelector('span[aria-hidden="true"]')?.textContent).toBe('3');
  });

  it('drops the old header links', async () => {
    mount('/channels');
    await screen.findByRole('navigation', { name: 'Main' });
    expect(screen.queryByRole('link', { name: 'New post' })).toBeNull();
    expect(document.querySelector('header')?.querySelector('a')).toBeNull();
  });

  it('leads from the account menu to the account settings', async () => {
    mount('/channels');
    fireEvent.click(await screen.findByRole('button', { name: 'Ada' }));
    const header = document.querySelector('header') as HTMLElement;
    fireEvent.click(within(header).getByRole('link', { name: 'Settings' }));
    expect(await screen.findByRole('combobox', { name: 'Language' })).toBeTruthy();
    expect(within(header).queryByRole('link', { name: 'Settings' })).toBeNull();
  });
});

const SUMMARY = {
  from: '2027-01-01',
  to: '2027-01-30',
  totals: { destinations: 4, metrics: {}, engagements: 17, viewed: null },
  days: [],
  channels: [
    {
      channelId: 'sa_1',
      provider: 'mastodon',
      destinations: 4,
      metrics: {},
      engagements: 17,
      viewed: null,
      followers: [],
      before: null,
    },
  ],
  topPosts: [],
};

describe('the Analytics page', () => {
  it('never asks for the summary for a role without analytics:read', async () => {
    const { calls } = mount('/analytics', 'client');
    expect(await screen.findByText(/Your role can't see statistics/)).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: 'Period' })).toBeNull();
    expect(calls).not.toContain(SUMMARY_PATH);
  });

  function failingLater() {
    const state = { failing: false };
    const summary = () =>
      state.failing
        ? Response.json({ error: { code: 'internal', message: '' } }, { status: 500 })
        : Response.json(SUMMARY);
    const { queryClient } = mount('/analytics', 'owner', summary);
    queryClient.setQueryDefaults(['analytics-summary'], { retry: false });
    return { state, queryClient };
  }

  it('keeps the report on screen when a refetch of it fails', async () => {
    const { state, queryClient } = failingLater();
    expect(await screen.findByRole('heading', { name: 'Channels' })).toBeTruthy();
    state.failing = true;
    await queryClient.refetchQueries({ queryKey: ['analytics-summary'] });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Channels' })).toBeTruthy();
  });

  it('drops the old figures when the summary for new filters fails', async () => {
    const { state } = failingLater();
    expect(await screen.findByRole('heading', { name: 'Channels' })).toBeTruthy();
    state.failing = true;
    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), {
      target: { value: '7' },
    });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Channels' })).toBeNull();
  });

  it('dims the old figures and says so while new filters load', async () => {
    let release = () => {};
    let held = false;
    const summary = () =>
      held
        ? new Promise<Response>((resolve) => {
            release = () => resolve(Response.json(SUMMARY));
          })
        : Response.json(SUMMARY);
    mount('/analytics', 'owner', summary);
    await screen.findByRole('heading', { name: 'Channels' });
    const status = screen.getByRole('status');
    const report = () => screen.getByRole('heading', { name: 'Channels' }).closest('[aria-busy]');
    const shown = status.previousElementSibling;
    const busy = () => [
      report()?.getAttribute('aria-busy'),
      report()?.classList.contains('opacity-50'),
      shown?.classList.contains('invisible') === false,
    ];
    expect(shown?.textContent).toBe('Loading…');
    expect(shown?.getAttribute('aria-hidden')).toBe('true');
    expect(status.textContent).toBe('');
    expect(busy()).toEqual(['false', false, false]);
    held = true;
    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), {
      target: { value: '7' },
    });
    await waitFor(() => expect(status.textContent).toBe('Loading…'));
    expect(screen.getByRole('status')).toBe(status);
    expect(busy()).toEqual(['true', true, true]);
    release();
    await waitFor(() => expect(status.textContent).toBe(''));
    expect(busy()).toEqual(['false', false, false]);
  });
});

describe('the restore pause notice', () => {
  const waiting = () => Response.json({ agents: 1, standingApprovals: 1, webhooks: 0 });

  it('tells an owner how many wait and links to them', async () => {
    mount('/settings/account', 'owner', notFound, waiting);
    const notice = await screen.findByText(
      /^2 API keys, agents, standing approvals and webhooks are paused/,
    );
    const link = within(notice.parentElement as HTMLElement).getByRole('link', { name: 'Review' });
    expect(link.getAttribute('href')).toBe('/settings/api-keys');
  });

  it('links to the webhooks when only they wait', async () => {
    mount('/settings/account', 'owner', notFound, () =>
      Response.json({ agents: 0, standingApprovals: 0, webhooks: 1 }),
    );
    const notice = await screen.findByText(/^1 API key, agent, standing approval or webhook is/);
    const link = within(notice.parentElement as HTMLElement).getByRole('link', { name: 'Review' });
    expect(link.getAttribute('href')).toBe('/settings/webhooks');
  });

  it('stays away when nothing waits, and never asks for an editor', async () => {
    mount('/settings/account', 'owner', notFound, () =>
      Response.json({ agents: 0, standingApprovals: 0, webhooks: 0 }),
    );
    await screen.findByRole('navigation', { name: 'Main' });
    expect(screen.queryByText(/paused after a restore/)).toBeNull();
    cleanup();
    const { calls } = mount('/settings/account', 'editor', notFound, waiting);
    await screen.findByRole('navigation', { name: 'Main' });
    expect(calls).not.toContain('/v1/workspaces/ws_1/grants/paused');
  });
});
