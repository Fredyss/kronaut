// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { dismissToast, toast } from '@kronaut/ui';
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
  const last = toast('');
  for (let id = 1; id <= last; id++) dismissToast(id);
});

const STANDING_LINE = 'The API key can schedule this post again.';
const AT = '2026-10-13T07:30:00.000Z';

function me() {
  return {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
  };
}

function destination(
  id: string,
  provider: string,
  state: string,
  standingApprovalId: string | null = null,
) {
  return {
    id,
    accountId: `acct_${id}`,
    provider,
    publishType: 'post',
    state,
    scheduledAt: AT,
    publishedAt: state === 'published' ? AT : null,
    remoteUrl: null,
    lastErrorCode: null,
    standingApprovalId,
  };
}

function summary(destinations: ReturnType<typeof destination>[]) {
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
    excerpt: 'Hello calendar',
    mediaCount: 0,
    destinations,
  };
}

type Summary = ReturnType<typeof summary>;

interface ServerOptions {
  readonly channels?: readonly ReturnType<typeof channel>[];
  readonly revoke?: () => Response;
  readonly holdRefetch?: boolean;
}

const CHANNELS = [
  channel('acct_a', 'bluesky', 'Ada on Bluesky'),
  channel('acct_b', 'threads', 'Ada on Threads'),
];

const FIXED: Readonly<Record<string, () => object>> = {
  '/v1/me': me,
  '/v1/workspaces/ws_1/onboarding': () => ({
    channel: true,
    apiKey: true,
    agentDraft: true,
    agentApproved: true,
    agentPublished: true,
  }),
};

function fakeServer(post: Summary, options: ServerOptions = {}) {
  const reschedules: string[] = [];
  const writes: string[] = [];
  let current = post;
  let ranges = 0;
  const reschedule = async (request: Request) => {
    const body = (await request.clone().json()) as { scheduleLocal: string; scheduleTz: string };
    reschedules.push(body.scheduleLocal);
    const at = Temporal.PlainDateTime.from(body.scheduleLocal)
      .toZonedDateTime(body.scheduleTz)
      .toInstant();
    current = {
      ...current,
      version: current.version + 2,
      scheduleLocal: body.scheduleLocal,
      destinations: current.destinations.map((d) => ({
        ...d,
        scheduledAt:
          d.state === 'scheduled' ? new Date(at.epochMilliseconds).toISOString() : d.scheduledAt,
        standingApprovalId: null,
      })),
    };
    return Response.json({
      ...current,
      items: [],
      createdAt: current.updatedAt,
      destinations: current.destinations.map((d) => ({
        ...d,
        deliveryMode: 'auto',
        settings: {},
        stateReason: null,
        version: 2,
      })),
    });
  };
  const write = (request: Request, path: string): Response => {
    writes.push(`${request.method} ${path}`);
    if (path.endsWith('/revoke')) {
      return options.revoke?.() ?? new Response(null, { status: 204 });
    }
    return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
  };
  const fetch = async (input: unknown): Promise<Response> => {
    const request = input as Request;
    const url = new URL(request.url);
    const path = url.pathname;
    const fixed = FIXED[path];
    if (fixed !== undefined) return Response.json(fixed());
    if (path === '/v1/workspaces/ws_1/posts/post_1/reschedule') return reschedule(request);
    if (request.method !== 'GET') return write(request, path);
    if (path === '/v1/workspaces/ws_1/channels') {
      return Response.json({ items: options.channels ?? CHANNELS });
    }
    if (url.searchParams.has('from')) {
      ranges += 1;
      if (options.holdRefetch === true && ranges > 1) return new Promise<Response>(() => {});
      return Response.json({ items: [current], truncated: false });
    }
    return Response.json({ items: [], truncated: false });
  };
  return { reschedules, writes, fetch };
}

function mountMoving(server: ReturnType<typeof fakeServer>) {
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch: server.fetch });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/?view=week&date=2026-10-14'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
}

function slot(label: RegExp): HTMLElement {
  const cell = screen
    .getAllByRole('cell')
    .find((c) => label.test(c.getAttribute('aria-label') ?? ''));
  const target = cell?.querySelector<HTMLElement>('[data-slot]');
  if (target == null) throw new Error(`no slot ${label}`);
  return target;
}

function chipsOn(prefix: string): HTMLElement[] {
  return screen
    .getAllByRole('cell')
    .filter((cell) => cell.getAttribute('aria-label')?.startsWith(prefix))
    .flatMap((cell) => within(cell).queryAllByRole('link', { name: /Hello calendar/ }));
}

async function scheduledChip(): Promise<HTMLElement> {
  const chips = await screen.findAllByRole('link', { name: /Scheduled.*Hello calendar/ }, COLD);
  const chip = chips[0];
  if (chip === undefined) throw new Error('no chip');
  return chip;
}

function byKeyboard(chip: HTMLElement) {
  chip.focus();
  fireEvent.keyDown(chip, { key: 'ArrowRight', shiftKey: true });
}

function byDrag(chip: HTMLElement) {
  const dataTransfer = { setData: vi.fn(), effectAllowed: 'all', dropEffect: 'none' };
  fireEvent.dragStart(chip, { dataTransfer });
  const target = slot(/^Wednesday, October 14 at 9:00/);
  fireEvent.dragOver(target, { dataTransfer });
  fireEvent.drop(target, { dataTransfer });
}

async function notice(): Promise<HTMLElement> {
  const text = await screen.findByText(/^Moved to Oct 1\d, 2026/);
  const box = text.closest<HTMLElement>('[role="status"]');
  if (box === null) throw new Error('no notice');
  return box;
}

const buttons = (box: HTMLElement) =>
  within(box)
    .getAllByRole('button')
    .map((button) => button.textContent);

warmUp(async () => {
  mountMoving(fakeServer(summary([destination('a', 'bluesky', 'scheduled')])));
  await scheduledChip();
});

describe('calendar moved notice with a standing approval', () => {
  it.each([
    ['keyboard', byKeyboard],
    ['drag', byDrag],
  ])('offers the revoke after a %s move of a covered post', async (_, move) => {
    const server = fakeServer(
      summary([
        destination('a', 'bluesky', 'scheduled', 'sa_1'),
        destination('b', 'threads', 'scheduled'),
      ]),
    );
    mountMoving(server);
    move(await scheduledChip());

    const box = await notice();
    expect(server.reschedules).toEqual(['2026-10-14T09:30:00']);
    expect(box.textContent).toMatch(/^Moved to Oct 14, 2026, 9:30\sAM GMT\+2/);
    expect(within(box).getByText(STANDING_LINE)).toBeDefined();
    expect(buttons(box)).toEqual(['Undo', 'Revoke standing approval', 'Dismiss']);
  });

  it('shows the notice as today when no scheduled destination is covered', async () => {
    const server = fakeServer(
      summary([
        destination('a', 'bluesky', 'scheduled'),
        destination('b', 'threads', 'blocked', 'sa_1'),
        destination('c', 'mastodon', 'canceled', 'sa_1'),
        destination('d', 'linkedin', 'published', 'sa_1'),
      ]),
    );
    mountMoving(server);
    byKeyboard(await scheduledChip());

    const box = await notice();
    expect(buttons(box)).toEqual(['Undo', 'Dismiss']);
    expect(screen.queryByText(STANDING_LINE)).toBeNull();
  });

  it('revokes at once with no confirm, closes the notice and confirms with a toast', async () => {
    const server = fakeServer(summary([destination('a', 'bluesky', 'scheduled', 'sa_1')]));
    mountMoving(server);
    byKeyboard(await scheduledChip());

    const box = await notice();
    fireEvent.click(within(box).getByRole('button', { name: 'Revoke standing approval' }));

    expect(screen.queryByText(/^Moved to/)).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(await screen.findByText('Standing approval revoked.')).toBeDefined();
    expect(server.writes).toEqual(['POST /v1/workspaces/ws_1/standing-approvals/sa_1/revoke']);
    expect(server.reschedules).toHaveLength(1);
  });

  it('shows a destructive toast with the API error when the revoke fails', async () => {
    const server = fakeServer(summary([destination('a', 'bluesky', 'scheduled', 'sa_1')]), {
      revoke: () => Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 }),
    });
    mountMoving(server);
    byKeyboard(await scheduledChip());

    fireEvent.click(
      within(await notice()).getByRole('button', { name: 'Revoke standing approval' }),
    );

    expect((await screen.findByRole('alert')).textContent).toContain(
      'This request was blocked. Reload the page and try again.',
    );
    expect(screen.queryByText('Standing approval revoked.')).toBeNull();
    expect(screen.queryByText(/^Moved to/)).toBeNull();
    expect(server.writes).toEqual(['POST /v1/workspaces/ws_1/standing-approvals/sa_1/revoke']);
  });

  it('names one button per standing approval and revokes only the one clicked', async () => {
    const server = fakeServer(
      summary([
        destination('a', 'bluesky', 'scheduled', 'sa_1'),
        destination('b', 'threads', 'scheduled', 'sa_2'),
        destination('c', 'bluesky', 'scheduled', 'sa_1'),
      ]),
    );
    mountMoving(server);
    byKeyboard(await scheduledChip());

    const box = await notice();
    await waitFor(() =>
      expect(buttons(box)).toEqual([
        'Undo',
        'Revoke standing approval for Ada on Bluesky',
        'Revoke standing approval for Ada on Threads',
        'Dismiss',
      ]),
    );
    expect(within(box).getAllByText(STANDING_LINE)).toHaveLength(1);
    fireEvent.click(
      within(box).getByRole('button', { name: 'Revoke standing approval for Ada on Threads' }),
    );

    expect(screen.queryByText(/^Moved to/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Revoke standing approval/ })).toBeNull();
    await screen.findByText('Standing approval revoked.');
    expect(server.writes).toEqual(['POST /v1/workspaces/ws_1/standing-approvals/sa_2/revoke']);
  });

  it('names a channel missing from the channel list by its provider', async () => {
    const server = fakeServer(
      summary([
        destination('a', 'bluesky', 'scheduled', 'sa_1'),
        destination('b', 'threads', 'scheduled', 'sa_2'),
      ]),
      { channels: [channel('acct_a', 'bluesky', 'Ada on Bluesky')] },
    );
    mountMoving(server);
    byKeyboard(await scheduledChip());

    const box = await notice();
    await waitFor(() =>
      expect(buttons(box)).toEqual([
        'Undo',
        'Revoke standing approval for Ada on Bluesky',
        'Revoke standing approval for Threads',
        'Dismiss',
      ]),
    );
  });

  it('keeps the voided cover from the reschedule response, so a second move offers no revoke', async () => {
    const server = fakeServer(summary([destination('a', 'bluesky', 'scheduled', 'sa_1')]), {
      holdRefetch: true,
    });
    mountMoving(server);
    byKeyboard(await scheduledChip());

    const first = await notice();
    expect(within(first).getByRole('button', { name: 'Revoke standing approval' })).toBeDefined();
    fireEvent.click(within(first).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(chipsOn('Wednesday, October 14')).toHaveLength(1));
    const [moved] = chipsOn('Wednesday, October 14');
    if (moved === undefined) throw new Error('no moved chip');
    byKeyboard(moved);

    await waitFor(() => expect(server.reschedules).toHaveLength(2));
    const second = await screen.findByText(/^Moved to Oct 15, 2026/);
    const box = second.closest<HTMLElement>('[role="status"]');
    if (box === null) throw new Error('no notice');
    expect(buttons(box)).toEqual(['Undo', 'Dismiss']);
    expect(screen.queryByText(STANDING_LINE)).toBeNull();
  });
});
