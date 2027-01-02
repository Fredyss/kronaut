// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { dismissToast, Toaster, toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Temporal } from 'temporal-polyfill';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../../base/api/client.ts';
import { LocaleContext } from '../../../base/locale/context.ts';
import { ApiKeySettingsPage } from '../settings-page.tsx';

afterEach(() => {
  cleanup();
  const last = toast('');
  for (let id = 1; id <= last; id++) dismissToast(id);
});

const ME = {
  instanceAdmin: false,
  user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

const STAMP = '2026-11-26T10:00:00.000Z';
const WS = '/v1/workspaces/ws_1';
const STANDING = `${WS}/standing-approvals`;
const REAUTH = '/v1/auth/reauthenticate';
const REAUTH_FAILED = "That didn't work. Check the password: too many wrong tries sign you out.";

type Row = Readonly<Record<string, unknown>>;

function apiKey(id: string, name: string, extra: Row = {}): Row {
  return {
    id,
    kind: 'api_key',
    name,
    status: 'active',
    scopes: ['posts:read', 'posts:schedule'],
    resourceScope: 'workspace',
    access: null,
    tokenPrefix: `kro_${id}`,
    rateLimitPerMinute: null,
    sponsorId: 'usr_1',
    expiresAt: null,
    revokedAt: null,
    createdAt: STAMP,
    ...extra,
  };
}

function channel(id: string, displayName: string, brandId: string | null = null): Row {
  return { id, displayName, brandId, provider: 'bluesky', status: 'active', groupIds: [] };
}

const CHANNELS = [
  channel('acct_a', 'Ada on Bluesky', 'brand_1'),
  channel('acct_b', 'Ada on Mastodon'),
  channel('acct_c', 'Shop on Bluesky', 'brand_1'),
];

function standing(id: string, grantId: string, channelId: string): Row {
  return {
    id,
    grantId,
    channelId,
    grantedBy: 'usr_1',
    windowStart: STAMP,
    windowEnd: '2026-12-26T00:00:00.000Z',
    dailyCap: 3,
    used: 1,
    createdAt: STAMP,
    revokedAt: null,
    revokedBy: null,
  };
}

interface Post {
  readonly path: string;
  readonly body: unknown;
  readonly key: string | null;
}

type Respond = (post: Post, attempt: number) => Response | undefined;

const granted = () =>
  Response.json({ items: [standing('sa_new', 'grt_1', 'acct_b')] }, { status: 201 });

function failure(status: number, code: string, details: string[] = []): Response {
  const list = details.map((detail) => ({ path: 'body', code: detail }));
  return Response.json({ error: { code, message: '', details: list } }, { status });
}

interface Setup {
  readonly keys?: Row[];
  readonly approvals?: Row[];
  readonly respond?: Respond;
}

function read(path: string, keys: Row[], live: Row[], reads: { standing: number }): Response {
  if (path === '/v1/me') return Response.json(ME);
  if (path === `${WS}/grants`) return Response.json({ items: keys, nextCursor: null });
  if (path === `${WS}/channels`) return Response.json({ items: CHANNELS });
  if (path === STANDING) {
    reads.standing += 1;
    return Response.json({ items: live });
  }
  return Response.json({ items: [] });
}

function mount({ keys = [apiKey('grt_1', 'CI bot')], approvals = [], respond }: Setup = {}) {
  const posts: Post[] = [];
  const reads = { standing: 0 };
  const live = [...approvals];
  let attempt = 0;
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const path = new URL(request.url).pathname;
    if (request.method === 'GET') return read(path, keys, live, reads);
    const text = await request.clone().text();
    const post = {
      path,
      body: text === '' ? null : JSON.parse(text),
      key: request.headers.get('Idempotency-Key'),
    };
    posts.push(post);
    if (path === STANDING) attempt += 1;
    const replaced = respond?.(post, attempt);
    if (replaced !== undefined) return replaced;
    if (path === REAUTH) return Response.json({ reauthenticatedAt: STAMP });
    live.push(standing('sa_new', 'grt_1', 'acct_b'));
    return granted();
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <ApiKeySettingsPage />
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return { posts, reads };
}

function zone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function today(): Temporal.PlainDate {
  return Temporal.Now.plainDateISO(zone());
}

function windowEnd(day: string): string {
  return Temporal.PlainDate.from(day)
    .add({ days: 1 })
    .toZonedDateTime(zone())
    .toString({ timeZoneName: 'never' });
}

async function row(name: string): Promise<HTMLElement> {
  const item = (await screen.findByText(name)).closest('li');
  if (item === null) throw new Error(`no row for ${name}`);
  return item;
}

async function openGrant(name = 'CI bot'): Promise<HTMLElement> {
  const item = await row(name);
  fireEvent.click(within(item).getByRole('button', { name: 'Grant standing approval' }));
  const dialog = screen.getByRole('dialog', { name: 'Grant standing approval' });
  await waitFor(() => expect(within(dialog).getAllByRole('option').length).toBeGreaterThan(1));
  return dialog;
}

function fields(dialog: HTMLElement) {
  return {
    channel: within(dialog).getByLabelText('Channel') as HTMLSelectElement,
    ends: within(dialog).getByLabelText('Ends') as HTMLInputElement,
    cap: within(dialog).getByLabelText('Daily cap') as HTMLInputElement,
  };
}

function fill(dialog: HTMLElement, values: { channel?: string; ends?: string; cap?: string }) {
  const field = fields(dialog);
  if (values.channel !== undefined) {
    fireEvent.change(field.channel, { target: { value: values.channel } });
  }
  if (values.ends !== undefined) fireEvent.change(field.ends, { target: { value: values.ends } });
  if (values.cap !== undefined) fireEvent.change(field.cap, { target: { value: values.cap } });
}

function submit(dialog: HTMLElement) {
  fireEvent.click(within(dialog).getByRole('button', { name: 'Grant' }));
}

function describedText(field: HTMLElement): string {
  const ids = (field.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  return ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
}

function grantPosts(posts: Post[]) {
  return posts.filter((post) => post.path === STANDING);
}

describe('API key standing approvals', () => {
  it('offers a grant only on active keys that can schedule', async () => {
    mount({
      keys: [
        apiKey('grt_1', 'CI bot'),
        apiKey('grt_2', 'Old bot', { status: 'revoked', revokedAt: STAMP }),
        apiKey('grt_3', 'Past bot', { status: 'expired', expiresAt: STAMP }),
        apiKey('grt_4', 'Reader', { scopes: ['posts:read'] }),
      ],
    });
    const name = 'Grant standing approval';
    expect(within(await row('CI bot')).getByRole('button', { name })).toBeDefined();
    expect(within(await row('Old bot')).queryByRole('button', { name })).toBeNull();
    expect(within(await row('Past bot')).queryByRole('button', { name })).toBeNull();
    expect(within(await row('Reader')).queryByRole('button', { name })).toBeNull();
  });

  it("lists each key's live standing approvals under it from one request", async () => {
    const { reads } = mount({
      keys: [
        apiKey('grt_1', 'CI bot'),
        apiKey('grt_2', 'Old bot', { status: 'revoked', revokedAt: STAMP }),
      ],
      approvals: [
        standing('sa_1', 'grt_1', 'acct_a'),
        standing('sa_2', 'grt_2', 'acct_b'),
        standing('sa_3', 'grt_1', 'acct_gone'),
      ],
    });
    const ci = await row('CI bot');
    await within(ci).findByText('Ada on Bluesky');
    expect(within(ci).queryByText('Ada on Mastodon')).toBeNull();
    expect(within(ci).getAllByRole('button', { name: 'Revoke' })).toHaveLength(1);
    expect(within(ci).getByText('1 scheduled so far')).toBeDefined();
    const old = await row('Old bot');
    expect(within(old).getByText('Ada on Mastodon')).toBeDefined();
    expect(within(old).queryByText('Ada on Bluesky')).toBeNull();
    expect(within(old).getByRole('button', { name: 'Revoke' })).toBeDefined();
    expect(reads.standing).toBe(1);
  });

  it('opens with the defaults and only the channels the key reaches', async () => {
    mount({
      keys: [
        apiKey('grt_1', 'CI bot', {
          resourceScope: 'restricted',
          access: { brandIds: [], locationIds: [], accountIds: ['acct_b'] },
        }),
      ],
    });
    const dialog = await openGrant();
    const field = fields(dialog);
    const options = within(field.channel).getAllByRole('option') as HTMLOptionElement[];
    expect(options.map((option) => [option.value, option.textContent])).toEqual([
      ['', 'Choose a channel'],
      ['acct_b', 'Ada on Mastodon'],
    ]);
    expect(field.channel.value).toBe('');
    expect(field.ends.value).toBe(today().add({ days: 30 }).toString());
    expect(field.cap.value).toBe('3');
  });

  it('shows the first problem under its field and sends nothing', async () => {
    const { posts } = mount();
    const dialog = await openGrant();
    const field = fields(dialog);
    const day = today();
    const steps: [
      Partial<Record<'channel' | 'ends' | 'cap', string>>,
      keyof typeof field,
      string,
    ][] = [
      [{ ends: '', cap: '0' }, 'channel', 'Pick a channel.'],
      [{ channel: 'acct_a' }, 'ends', 'Pick a date from today on.'],
      [{ ends: day.subtract({ days: 1 }).toString() }, 'ends', 'Pick a date from today on.'],
      [{ ends: day.add({ days: 90 }).toString() }, 'ends', 'Pick a date within the next 90 days.'],
      [{ ends: day.add({ days: 89 }).toString() }, 'cap', 'Pick a whole number from 1 to 20.'],
      [{ cap: '21' }, 'cap', 'Pick a whole number from 1 to 20.'],
    ];
    for (const [values, invalid, message] of steps) {
      fill(dialog, values);
      submit(dialog);
      await within(dialog).findByText(message);
      for (const name of ['channel', 'ends', 'cap'] as const) {
        const flagged = field[name].getAttribute('aria-invalid') === 'true';
        expect([name, flagged]).toEqual([name, name === invalid]);
      }
      expect(describedText(field[invalid])).toContain(message);
      expect(within(dialog).getByRole('button', { name: 'Grant' }).hasAttribute('disabled')).toBe(
        false,
      );
    }
    expect(posts).toEqual([]);
  });

  it('grants, closes, toasts and shows the new row', async () => {
    const { posts, reads } = mount();
    await waitFor(() => expect(reads.standing).toBe(1));
    const dialog = await openGrant();
    const ends = today().add({ days: 10 }).toString();
    fill(dialog, { channel: 'acct_b', ends, cap: ' 5 ' });
    submit(dialog);
    await screen.findByText('Standing approval granted.');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const sent = grantPosts(posts);
    expect(sent.map((post) => post.body)).toEqual([
      { grantId: 'grt_1', channelIds: ['acct_b'], windowEnd: windowEnd(ends), dailyCap: 5 },
    ]);
    expect(sent[0]?.key).toMatch(/.+/);
    await waitFor(() => expect(reads.standing).toBe(2));
    expect(await within(await row('CI bot')).findByText('Ada on Mastodon')).toBeDefined();
  });

  it('asks for the password on reauth_required and resends under a new key', async () => {
    let password = 0;
    const { posts } = mount({
      respond: (post, attempt) => {
        if (post.path === REAUTH) {
          password += 1;
          return password === 1 ? failure(401, 'unauthenticated') : undefined;
        }
        return attempt === 1 ? failure(403, 'forbidden', ['reauth_required']) : undefined;
      },
    });
    const dialog = await openGrant();
    fill(dialog, { channel: 'acct_a', cap: '4' });
    submit(dialog);
    await screen.findByRole('dialog', { name: 'Confirm your password' });
    await screen.findByText('Granting a standing approval needs your password.');
    expect(within(dialog).queryByRole('alert')).toBeNull();
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText(REAUTH_FAILED)).toBeDefined();
    expect(screen.getByRole('dialog', { name: 'Confirm your password' })).toBeDefined();
    expect(grantPosts(posts)).toHaveLength(1);

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByText('Standing approval granted.');
    const sent = grantPosts(posts);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.body).toEqual(sent[0]?.body);
    expect(sent[0]?.key).toMatch(/.+/);
    expect(sent[1]?.key).not.toBe(sent[0]?.key);
    expect(posts.filter((post) => post.path === REAUTH).map((post) => post.body)).toEqual([
      { password: 'wrong' },
      { password: 'correct horse' },
    ]);
  });

  it('closing the password dialog leaves no error and sends nothing more', async () => {
    const { posts } = mount({
      respond: (post) =>
        post.path === STANDING ? failure(403, 'forbidden', ['reauth_required']) : undefined,
    });
    const dialog = await openGrant();
    fill(dialog, { channel: 'acct_a' });
    submit(dialog);
    await screen.findByRole('dialog', { name: 'Confirm your password' });
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Confirm your password' })).toBeNull(),
    );
    expect(within(dialog).queryByRole('alert')).toBeNull();
    expect(posts.map((post) => post.path)).toEqual([STANDING]);
  });

  it.each([
    [
      '409',
      () => failure(409, 'conflict'),
      'This key already has a standing approval on this channel. Revoke it first.',
    ],
    [
      '422 policy_needs_more_approvals',
      () => failure(422, 'unprocessable', ['policy_needs_more_approvals']),
      "This channel's approval policy asks for more than one approval, so a standing approval can't cover it.",
    ],
    [
      '403 without reauth',
      () => failure(403, 'forbidden', ['approvals:decide']),
      'This request was blocked. Reload the page and try again.',
    ],
    [
      '422 too_long',
      () => failure(422, 'unprocessable', ['too_long']),
      'Check the fields and try again.',
    ],
    ['429', () => failure(429, 'rate_limited'), 'Too many attempts. Wait a moment and try again.'],
    [
      '409 idempotency_key_reused',
      () => failure(409, 'idempotency_key_reused'),
      "That didn't go through. Try again.",
    ],
  ])('maps a %s to its message and keeps the form', async (_name, reply, message) => {
    const { posts } = mount({ respond: (post) => (post.path === STANDING ? reply() : undefined) });
    const dialog = await openGrant();
    const ends = today().add({ days: 5 }).toString();
    fill(dialog, { channel: 'acct_c', ends, cap: '7' });
    submit(dialog);
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toBe(message);
    expect(screen.queryByRole('dialog', { name: 'Confirm your password' })).toBeNull();
    const field = fields(dialog);
    expect([field.channel.value, field.ends.value, field.cap.value]).toEqual(['acct_c', ends, '7']);
    expect(screen.queryByText('Standing approval granted.')).toBeNull();
    expect(grantPosts(posts)).toHaveLength(1);
  });

  it('clears a server error when the next submit finds a field problem', async () => {
    const { posts } = mount({
      respond: (post) => (post.path === STANDING ? failure(409, 'conflict') : undefined),
    });
    const dialog = await openGrant();
    fill(dialog, { channel: 'acct_a' });
    submit(dialog);
    await within(dialog).findByText(/already has a standing approval/);
    fill(dialog, { cap: '0' });
    submit(dialog);
    await within(dialog).findByText('Pick a whole number from 1 to 20.');
    expect(within(dialog).queryByText(/already has a standing approval/)).toBeNull();
    expect(grantPosts(posts)).toHaveLength(1);
  });
});
