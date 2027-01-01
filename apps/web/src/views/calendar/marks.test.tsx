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

afterEach(cleanup);

const COPY_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';

function post(id: string, excerpt: string, at: string, destination: object = {}) {
  return {
    id,
    version: 3,
    title: null,
    publishSummary: 'scheduled',
    tags: [],
    scheduleMode: 'instant',
    scheduleLocal: '2026-09-29T09:30:00',
    scheduleTz: 'Europe/Bratislava',
    updatedAt: '2026-09-28T08:00:00.000Z',
    excerpt,
    mediaCount: 0,
    thumbnail: null,
    approvalRequest: null,
    destinations: [
      {
        id: `dest_${id}`,
        accountId: 'acct_a',
        provider: 'bluesky',
        publishType: 'post',
        state: 'scheduled',
        scheduledAt: at,
        publishedAt: null,
        remoteUrl: null,
        lastErrorCode: null,
        customized: false,
        standingApprovalId: null,
        ...destination,
      },
    ],
  };
}

const OUT = post('post_1', 'Already out', '2026-09-29T07:30:00.000Z', { state: 'published' });

function mount(items: readonly object[], { view = 'week', role = 'owner' } = {}) {
  const writes: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const { url, method } = input as Request;
      const { pathname, searchParams } = new URL(url);
      if (method !== 'GET') writes.push(`${method} ${pathname}`);
      if (pathname === '/v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
        });
      }
      if (pathname.endsWith('/channels')) {
        return Response.json({ items: [channel('acct_a', 'bluesky', 'Ada')] });
      }
      if (pathname.endsWith('/duplicate')) return Response.json({ id: COPY_ID }, { status: 201 });
      if (pathname === '/v1/workspaces/ws_1/posts') {
        return Response.json({ items: searchParams.has('from') ? items : [], truncated: false });
      }
      return new Promise<Response>(() => undefined);
    },
  });
  const history = createMemoryHistory({ initialEntries: [`/?view=${view}&date=2026-10-01`] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, writes };
}

const card = (name: RegExp) => screen.findByRole('link', { name }, COLD);

function drag(from: HTMLElement, day: string, kind: 'day' | 'slot' = 'day') {
  const target = document.querySelector(`[data-${kind}="${day}"]`);
  if (target === null) throw new Error(`no ${kind} ${day}`);
  const dataTransfer = { setData: vi.fn(), effectAllowed: 'all', dropEffect: 'none' };
  fireEvent.dragStart(from, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer });
  fireEvent.drop(target, { dataTransfer });
}

warmUp(async () => {
  mount([OUT]);
  await card(/Already out/);
});

describe('a live video without its cover', () => {
  const video = (cover: string, state = 'published') =>
    post('post_1', 'Already out', '2026-09-29T07:30:00.000Z', {
      state,
      publishedAt: '2026-09-29T07:30:00.000Z',
      coverResult: { state: cover },
    });

  it.each([
    ['not_set', 'Cover not set'],
    ['unclear', 'Check the cover'],
  ])('is marked when it is %s', async (state, mark) => {
    mount([video(state)]);
    expect((await card(/Already out/)).textContent).toContain(mark);
  });

  it.each(['canceled', 'scheduled', 'publishing', 'verifying', 'retry_wait'])(
    'is marked when the rest of its post is %s',
    async (state) => {
      mount([video('not_set', state)]);
      expect((await card(/Already out/)).textContent).toContain('Cover not set');
    },
  );

  it.each([
    ['failed', /failed/i],
    ['blocked', /blocked/i],
    ['unconfirmed', /not confirmed/i],
  ])('leaves the word to a post that is %s', async (state, word) => {
    mount([video('not_set', state)]);
    const text = (await card(/Already out/)).textContent;
    expect(text).toMatch(word);
    expect(text).not.toMatch(/cover/i);
  });

  it('shows on a canceled channel before another one that went well', async () => {
    const entry = video('not_set', 'canceled');
    const fine = { ...OUT.destinations[0], id: 'dest_2' };
    mount([{ ...entry, destinations: [fine, ...entry.destinations] }]);
    expect((await card(/Already out/)).textContent).toContain('Cover not set');
  });

  it.each(['waiting', 'set', 'stopped'])('is not marked when it is %s', async (state) => {
    mount([video(state)]);
    expect((await card(/Already out/)).textContent).not.toMatch(/cover/i);
  });
});

describe('notes on a card', () => {
  const NEAR = [
    post('post_1', 'First one', '2026-10-02T07:30:00.000Z'),
    post('post_2', 'Second one', '2026-10-02T07:45:00.000Z', { customized: true }),
  ];

  it('says which posts are close together, and on which channel', async () => {
    mount(NEAR);
    const first = await card(/First one/);
    expect(within(first).getByText('Close to another post')).toBeDefined();
    await waitFor(() =>
      expect(first.getAttribute('aria-label')).toContain(
        'Less than half an hour from another post on Ada on Bluesky',
      ),
    );
    expect(within(first).queryByText('Customized')).toBeNull();
  });

  it('marks a customized post in words, and in the month by a named icon', async () => {
    mount(NEAR);
    const second = await card(/Second one/);
    expect(within(second).getByText('Customized')).toBeDefined();
    await waitFor(() =>
      expect(second.getAttribute('aria-label')).toContain('Customized for Ada on Bluesky'),
    );
    cleanup();
    mount(NEAR, { view: 'month' });
    const line = await card(/Second one/);
    expect(within(line).queryByText('Customized')).toBeNull();
    await waitFor(() =>
      expect(line.querySelector('[title="Customized for Ada on Bluesky"]')).not.toBeNull(),
    );
  });
});

describe('dragging a published post', () => {
  it('offers a copy and changes nothing until the person says yes', async () => {
    const { router, writes } = mount([OUT]);
    drag(await card(/Already out/), '2026-10-02');
    const offer = await screen.findByRole('dialog', { name: 'Duplicate this post?' });
    expect(offer.textContent).toMatch(/copy for .*Oct 2.*9:30/);
    expect(writes).toEqual([]);
    fireEvent.click(within(offer).getByRole('button', { name: 'Duplicate' }));
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        compose: COPY_ID,
        at: '2026-10-02T09:30',
        tz: 'Europe/Bratislava',
      }),
    );
    expect(writes).toEqual(['POST /v1/workspaces/ws_1/posts/post_1/duplicate']);
  });

  it('offers the hour it is dropped on in the day view', async () => {
    mount([post('post_1', 'Already out', '2026-10-01T07:30:00.000Z', { state: 'published' })], {
      view: 'day',
    });
    drag(await card(/Already out/), '2026-10-01T15', 'slot');
    const offer = await screen.findByRole('dialog', { name: 'Duplicate this post?' });
    expect(offer.textContent).toMatch(/Oct 1.*3:30/);
  });

  it('makes no copy when the person cancels', async () => {
    const { writes } = mount([OUT]);
    drag(await card(/Already out/), '2026-10-02');
    const offer = await screen.findByRole('dialog', { name: 'Duplicate this post?' });
    fireEvent.click(within(offer).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(writes).toEqual([]);
  });

  it('does nothing on a day that has passed', async () => {
    mount([OUT]);
    drag(await card(/Already out/), '2026-09-30');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers it from the keyboard, with a hint', async () => {
    mount([OUT]);
    const out = await card(/Already out/);
    expect(out.getAttribute('aria-describedby')).toBe('calendar-copy-hint');
    fireEvent.keyDown(out, { key: 'ArrowDown', shiftKey: true });
    const offer = await screen.findByRole('dialog', { name: 'Duplicate this post?' });
    expect(offer.textContent).toMatch(/Oct 6/);
  });

  it('stays still for a role that may not make posts', async () => {
    mount([OUT], { role: 'viewer' });
    const out = await card(/Already out/);
    expect(out.getAttribute('draggable')).not.toBe('true');
    drag(out, '2026-10-02');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
