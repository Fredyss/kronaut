// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Temporal } from 'temporal-polyfill';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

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
  served = POSTS;
});

const DONE = {
  channel: true,
  apiKey: true,
  agentDraft: true,
  agentApproved: true,
  agentPublished: true,
};

function post(id: string, excerpt: string, scheduledAt: string | null) {
  return {
    id,
    version: 1,
    title: null,
    publishSummary: 'scheduled',
    tags: [],
    scheduleMode: 'instant',
    scheduleLocal: '2026-10-13T09:30:00',
    scheduleTz: 'Europe/Bratislava',
    updatedAt: '2026-10-01T08:00:00.000Z',
    excerpt,
    mediaCount: 0,
    thumbnail: null,
    destinations:
      scheduledAt === null
        ? []
        : [
            {
              id: `dst_${id}`,
              accountId: 'acct_1',
              provider: 'bluesky',
              publishType: 'post',
              state: 'scheduled',
              scheduledAt,
              publishedAt: null,
              remoteUrl: null,
              lastErrorCode: null,
            },
          ],
  };
}

const POSTS = [
  post('post_1', 'Morning post', '2026-10-13T07:30:00.000Z'),
  post('post_2', 'Evening post', '2026-10-13T16:00:00.000Z'),
];

let served = POSTS;

function mount(role: string) {
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = new URL((input as Request).url);
      if (request.pathname === '/v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
        });
      }
      if (request.pathname === '/v1/workspaces/ws_1/onboarding') return Response.json(DONE);
      if (request.pathname === '/v1/workspaces/ws_1/posts') {
        const ranged = request.searchParams.has('from');
        return Response.json({ items: ranged ? served : [], truncated: false });
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const history = createMemoryHistory({ initialEntries: ['/?view=list&date=2026-10-14'] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { history };
}

warmUp(async () => {
  mount('owner');
  await screen.findByRole('link', { name: /Morning post/ }, COLD);
});

describe('selecting posts for review', () => {
  it('shares the selected posts in one link from the list view', async () => {
    mount('editor');
    fireEvent.click(await screen.findByLabelText('Select for review: Morning post'));
    fireEvent.click(screen.getByLabelText('Select for review: Evening post'));
    const bar = screen.getByRole('region', { name: '2 posts selected' });
    fireEvent.click(within(bar).getByRole('button', { name: 'Share for review' }));
    const dialog = await screen.findByRole('dialog', { name: 'Share for review' });
    expect(
      within(dialog).getByText(
        'One person outside the workspace sees these 2 posts as they stand and can comment on them.',
      ),
    ).toBeTruthy();
  });

  it('drops a selected post that is no longer listed', async () => {
    const { history } = mount('owner');
    fireEvent.click(await screen.findByLabelText('Select for review: Morning post'));
    fireEvent.click(screen.getByLabelText('Select for review: Evening post'));
    expect(screen.getByRole('region', { name: '2 posts selected' })).toBeTruthy();
    served = [post('post_2', 'Evening post', '2026-10-28T16:00:00.000Z')];
    history.push('/?view=list&date=2026-10-28');
    await screen.findByRole('region', { name: '1 post selected' });
    const kept = screen.getByLabelText('Select for review: Evening post') as HTMLInputElement;
    expect(kept.checked).toBe(true);
    expect(screen.queryByLabelText('Select for review: Morning post')).toBeNull();
  });

  it('clears the selection', async () => {
    mount('owner');
    const box = (await screen.findByLabelText(
      'Select for review: Morning post',
    )) as HTMLInputElement;
    fireEvent.click(box);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByRole('region', { name: /selected/ })).toBeNull();
    expect(box.checked).toBe(false);
  });

  it('offers no selection to a role that cannot make links', async () => {
    mount('contributor');
    await screen.findByRole('link', { name: /Morning post/ });
    expect(screen.queryByLabelText(/Select for review/)).toBeNull();
  });
});
