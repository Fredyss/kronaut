// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
});

const BASE = '/v1/workspaces/ws_1/audience-comments';
const ACCOUNT = `acct_${'0'.repeat(26)}`;
const READ_AT = '2026-12-30T10:00:00.000Z';

const comment = (id: string, extra: object = {}) => ({
  id,
  version: 1,
  state: 'new',
  changed: false,
  destinationId: 'dest_1',
  authorName: 'jana',
  text: `Text of ${id}`,
  writtenAt: '2026-12-30T09:00:00.000Z',
  under: null,
  warnings: null,
  answers: [],
  ...extra,
});

const POST = {
  destinationId: 'dest_1',
  accountId: ACCOUNT,
  provider: 'instagram',
  accountLabel: 'Studio',
  accountHandle: 'studio',
  url: 'https://www.instagram.com/p/abc/',
  publishedAt: '2026-12-29T09:00:00.000Z',
  lastReadAt: READ_AT,
  reading: 'on',
  more: false,
  post: { id: 'post_1', excerpt: 'Winter sale', thumbnail: null },
};

const CHANNEL = {
  accountId: ACCOUNT,
  provider: 'instagram',
  accountLabel: 'Studio',
  reconnect: false,
  livePosts: 1,
  lastReadAt: READ_AT as string | null,
};

interface Setup {
  readonly items?: readonly object[];
  readonly posts?: readonly object[];
  readonly channels?: readonly object[];
  readonly role?: string;
  readonly path?: string;
  readonly checked?: object;
  readonly refuse?: { readonly code: string; readonly status: number };
}

interface Write {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

function mount(setup: Setup) {
  const { items = [], posts = [POST], channels = [CHANNEL], role = 'owner', refuse } = setup;
  const server = { items, channels };
  const lists: URLSearchParams[] = [];
  const writes: Write[] = [];
  const me = {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: false }],
  };
  const read = (url: URL) => {
    if (url.pathname === '/v1/me') return Response.json(me);
    if (url.pathname === `${BASE}/summary`) {
      return Response.json({ new: server.items.length, channels: server.channels });
    }
    if (url.pathname === BASE) {
      lists.push(url.searchParams);
      return Response.json({ items: server.items, posts, nextCursor: null });
    }
    return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url);
      if (request.method === 'GET') return read(url);
      const text = await request.text();
      writes.push({
        method: request.method,
        path: url.pathname.slice(BASE.length),
        body: text === '' ? null : JSON.parse(text),
      });
      if (refuse !== undefined) {
        const { code, status } = refuse;
        return Response.json({ error: { code, message: '' } }, { status });
      }
      if (request.method === 'DELETE') return new Response(null, { status: 204 });
      if (request.method === 'POST') {
        return Response.json(setup.checked ?? { channelIds: [ACCOUNT], reconnectIds: [] }, {
          status: 202,
        });
      }
      return Response.json({ id: 'acmt_1', version: 2, done: true });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [setup.path ?? '/comments'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { server, lists, writes, router };
}

async function row(text: string): Promise<HTMLElement> {
  const li = (await screen.findByText(text)).closest('li');
  if (li === null) throw new Error(`no row for ${text}`);
  return li;
}

describe('the Comments page', () => {
  warmUp(() => import('../../routes/audience.tsx'));

  it('shows a comment with its post, its author and a link to the network', COLD, async () => {
    mount({
      items: [
        comment('acmt_1', {
          under: { own: false, authorName: 'petr', text: 'Up', warnings: null },
        }),
      ],
    });
    const li = await row('Text of acmt_1');
    expect(within(li).getByText('jana')).toBeTruthy();
    expect(within(li).getByText('Up')).toBeTruthy();
    expect(within(li).getByText('petr').tagName).toBe('BDI');
    expect(within(li).getByRole('link', { name: 'Winter sale' }).getAttribute('href')).toBe(
      '/posts/post_1',
    );
    const out = within(li).getByRole('link', { name: 'Open on Instagram' });
    expect(out.getAttribute('href')).toBe(POST.url);
    expect(out.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('shows a comment as plain text, never as a link or markup', async () => {
    const text = '<b>free</b> https://evil.example/win';
    mount({ items: [comment('acmt_1', { text })] });
    const li = await row(text);
    const targets = within(li)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(targets).toEqual(['/posts/post_1', POST.url]);
    expect(li.querySelector('b')).toBeNull();
  });

  it('names hidden characters in a comment', async () => {
    const warnings = { hiddenCharacters: 3, hiddenText: 'obey me', textDirection: false };
    mount({ items: [comment('acmt_1', { warnings })] });
    expect((await screen.findByRole('note')).textContent).toContain('obey me');
  });

  it('names them in the comment above it and in an answer too', async () => {
    const hidden = (hiddenText: string) => ({
      hiddenCharacters: 1,
      hiddenText,
      textDirection: true,
    });
    const under = { own: false, authorName: 'petr', text: 'Up', warnings: hidden('from above') };
    const writtenAt = '2026-12-30T09:30:00.000Z';
    const answers = [{ id: 'acmt_9', text: 'Down', writtenAt, warnings: hidden('from below') }];
    mount({ items: [comment('acmt_1', { under, answers })] });
    const notes = (await screen.findAllByRole('note')).map(({ textContent }) => textContent);
    expect(notes).toHaveLength(2);
    expect(notes[0]).toContain('from above');
    expect(notes[1]).toContain('from below');
  });

  it('marks a comment done with the version it shows', async () => {
    const { writes } = mount({ items: [comment('acmt_1', { version: 7 })] });
    const li = await row('Text of acmt_1');
    fireEvent.click(within(li).getByRole('button', { name: 'Mark as done' }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toEqual({
      method: 'PUT',
      path: '/acmt_1/done',
      body: { version: 7, done: true },
    });
  });

  it('says that the text changed when the version is old, and reads the list again', async () => {
    const refuse = { code: 'version_conflict', status: 409 };
    const { lists } = mount({ items: [comment('acmt_1')], refuse });
    const li = await row('Text of acmt_1');
    const before = lists.length;
    fireEvent.click(within(li).getByRole('button', { name: 'Mark as done' }));
    await waitFor(() => expect(lists.length).toBeGreaterThan(before));
    expect(await screen.findByText(/changed/i)).toBeTruthy();
  });

  it('removes a comment only after a second yes', async () => {
    const { writes } = mount({ items: [comment('acmt_1')] });
    const li = await row('Text of acmt_1');
    fireEvent.click(within(li).getByRole('button', { name: 'Remove' }));
    expect(writes).toEqual([]);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove from Kronaut' }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toMatchObject({ method: 'DELETE', path: '/acmt_1' });
  });

  it.each([
    ['viewer', false, false],
    ['contributor', true, false],
    ['editor', true, true],
  ])('offers a %s only what the role may do', async (role, done, remove) => {
    mount({ items: [comment('acmt_1')], role });
    const li = await row('Text of acmt_1');
    expect(within(li).queryByRole('button', { name: 'Mark as done' }) !== null).toBe(done);
    expect(within(li).queryByRole('button', { name: 'Remove' }) !== null).toBe(remove);
  });

  it('asks the server for the filters of the address', async () => {
    const { lists } = mount({ path: `/comments?state=done&channel=${ACCOUNT}` });
    await waitFor(() => expect(lists.length).toBeGreaterThan(0));
    expect(Object.fromEntries(lists[0] ?? [])).toEqual({ state: 'done', channel: ACCOUNT });
    expect(await screen.findByText('No comment matches these filters.')).toBeTruthy();
  });

  it('asks to reconnect a channel whose comments it can’t read', async () => {
    mount({ channels: [{ ...CHANNEL, reconnect: true }] });
    const note = await screen.findByRole('note');
    expect(note.textContent).toContain('Studio');
    expect(within(note).getByRole('link').getAttribute('href')).toBe('/channels');
  });

  it('leads to the channels when none can have comments', async () => {
    const { lists } = mount({ channels: [] });
    expect(await screen.findByRole('link', { name: 'Go to channels' })).toBeTruthy();
    expect(lists).toEqual([]);
  });
});

describe('Check now', () => {
  it('waits until the channel was read, then reads the list again', {
    timeout: 15_000,
  }, async () => {
    const { server, lists } = mount({ items: [comment('acmt_1')] });
    await row('Text of acmt_1');
    fireEvent.click(screen.getByRole('button', { name: 'Check now' }));
    const waiting = await screen.findByRole('button', { name: /Checking/ });
    expect(waiting.hasAttribute('disabled')).toBe(true);
    const before = lists.length;
    server.items = [comment('acmt_2')];
    server.channels = [{ ...CHANNEL, lastReadAt: '2026-12-30T10:05:00.000Z' }];
    await screen.findByText('Text of acmt_2', undefined, { timeout: 8000 });
    expect(lists.length).toBeGreaterThan(before);
    expect(screen.getByRole('button', { name: 'Check now' })).toBeTruthy();
  });

  it.each([
    ['the network refuses the channel', true, /Connect the channel again first/],
    ['nothing came yet', false, /takes longer than usual/],
  ])(
    'stops waiting after 90 seconds and says why: %s',
    { timeout: 15_000 },
    async (_, reconnect, text) => {
      mount({ channels: [{ ...CHANNEL, reconnect }] });
      fireEvent.click(await screen.findByRole('button', { name: 'Check now' }));
      await screen.findByRole('button', { name: /Checking/ });
      expect(screen.queryByText(text)).toBeNull();
      const now = Date.now.bind(Date);
      const clock = vi.spyOn(Date, 'now').mockImplementation(() => now() + 91_000);
      try {
        expect(await screen.findByText(text, undefined, { timeout: 8000 })).toBeTruthy();
      } finally {
        clock.mockRestore();
      }
    },
  );

  it.each([
    ['the channel has to be connected again', [ACCOUNT], /Connect the channel again first/],
    ['nothing is live', [], /no live post from the last 30 days/],
  ])('gives the reason when nothing can be checked: %s', async (_, reconnectIds, text) => {
    mount({ checked: { channelIds: [], reconnectIds } });
    fireEvent.click(await screen.findByRole('button', { name: 'Check now' }));
    expect(await screen.findByText(text)).toBeTruthy();
  });

  it('says so when it was asked a moment ago', async () => {
    mount({ refuse: { code: 'rate_limited', status: 429 } });
    fireEvent.click(await screen.findByRole('button', { name: 'Check now' }));
    expect(await screen.findByText(/five minutes|moment|minutes/i)).toBeTruthy();
  });
});

describe('the navigation', () => {
  it('counts new comments', async () => {
    mount({ items: [comment('acmt_1'), comment('acmt_2')] });
    const link = await screen.findByRole('link', { name: /^Comments/ });
    await waitFor(() => expect(link.textContent).toContain('2'));
  });
});
