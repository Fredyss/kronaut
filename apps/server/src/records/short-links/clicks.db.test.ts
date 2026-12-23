import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { EgressError } from '@kronaut/egress';
import { sql } from 'kysely';
import { pino } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  call,
  db,
  insertGrant,
  keyring,
  owner,
  ownerAuth,
  SYSTEM,
  startPosts,
  stopPosts,
  viewerAuth,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { hoursAfter, type Published, publishOne } from '../analytics/testing.ts';
import { pullClicks } from './clicks.ts';
import { linkHash } from './target.ts';
import { dubLink, type ShortenerReply, shortenerServer } from './testing.ts';

const KEY = 'dub_CANARY_clicks_51ab';
const server = shortenerServer();
const logs: string[] = [];
const logger = pino({ level: 'info' }, { write: (line: string) => void logs.push(line) });
let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, pino({ level: 'silent' }), undefined, server);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

afterEach(async () => {
  server.reset();
  logs.length = 0;
  await owner.withActor(SYSTEM, async (trx) => {
    await trx.deleteFrom('short_links').execute();
    await trx.deleteFrom('link_shorteners').execute();
  });
});

async function connectDub() {
  server.reply({ body: [] });
  const reply = await call('POST', 'link-shortener', ownerAuth, { provider: 'dub', apiKey: KEY });
  expect(reply.status).toBe(201);
  server.reset();
}

async function addLinks(target: Published, ...ids: readonly string[]) {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('short_links')
      .values(
        ids.map((id) => ({
          workspace_id: workspaceId,
          destination_id: target.destinationId,
          url_sha256: linkHash(id),
          long_url: `https://blog.example.test/${id}`,
          target: `https://blog.example.test/${id}`,
          short_url: `https://dub.sh/${id}`,
          link_id: id,
          state: 'ready',
        })),
      )
      .execute(),
  );
}

function setLink(id: string, values: { clicks_due_at?: Date; state?: string }) {
  return owner.withActor(SYSTEM, async (trx) => {
    const result = await trx
      .updateTable('short_links')
      .set(values)
      .where('link_id', '=', id)
      .executeTakeFirst();
    expect(Number(result.numUpdatedRows)).toBe(1);
  });
}

async function linkRow(id: string) {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('short_links')
      .select(['clicks', 'clicks_read_at', 'clicks_due_at'])
      .where('link_id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  return { clicks: row.clicks, readAt: row.clicks_read_at, dueAt: row.clicks_due_at };
}

function date(at: Temporal.Instant): Date {
  return new Date(at.epochMilliseconds);
}

function counted(id: string, clicks: number): ShortenerReply {
  return { body: { ...dubLink(id, `https://blog.example.test/${id}`), clicks } };
}

async function pull(at: Temporal.Instant, budgetMs?: number) {
  const deps = { db, keyring, http: server, logger, now: () => at };
  const detail = await pullClicks(budgetMs === undefined ? deps : { ...deps, budgetMs });
  return JSON.parse(detail) as Record<string, number>;
}

describe('the click count job', () => {
  it('reads hourly on the first day, every 6 hours in the first week, then daily', async () => {
    const target = await publishOne('clicks-steps');
    await connectDub();
    await addLinks(target, 'steps');
    for (const [age, wait, clicks] of [
      [1, 1, 3],
      [30, 6, 5],
      [200, 24, 4],
    ] as const) {
      const at = hoursAfter(target, age);
      server.reply(counted('steps', clicks));
      expect(await pull(at)).toMatchObject({ read: 1, stopped: 0 });
      expect(await linkRow('steps')).toEqual({
        clicks: String(clicks),
        readAt: date(at),
        dueAt: date(at.add({ hours: wait })),
      });
      expect(await pull(at.add({ minutes: 45 }))).toMatchObject({ read: 0 });
    }
    expect(server.calls).toHaveLength(3);
  });

  it('asks nothing for a post that is not published, or without a shortener', async () => {
    const target = await publishOne('clicks-idle');
    await addLinks(target, 'idle');
    expect(await pull(hoursAfter(target, 1))).toMatchObject({ read: 0, stopped: 0 });
    await connectDub();
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update post_destinations set state = 'scheduled' where id = ${target.destinationId}`.execute(
        trx,
      );
    });
    expect(await pull(hoursAfter(target, 1))).toMatchObject({ read: 0, stopped: 0 });
    expect(server.calls).toEqual([]);
  });

  it.each([
    ['refuses', { status: 404 }],
    ['answers without a count for', { body: {} }],
    ['redirects', { error: new EgressError('too_many_redirects') }],
  ])(
    'skips a day for a link the shortener %s and still reads the next one',
    async (_name, failure) => {
      const target = await publishOne('clicks-gone');
      const at = hoursAfter(target, 3);
      await connectDub();
      await addLinks(target, 'gone', 'kept');
      await setLink('gone', { clicks_due_at: date(at.subtract({ hours: 2 })) });
      await setLink('kept', { clicks_due_at: date(at.subtract({ hours: 1 })) });
      server.reply(failure, counted('kept', 9));
      expect(await pull(at)).toMatchObject({ read: 1, postponed: 1, stopped: 0 });
      expect(await linkRow('gone')).toEqual({
        clicks: null,
        readAt: null,
        dueAt: date(at.add({ hours: 24 })),
      });
      expect(await linkRow('kept')).toMatchObject({ clicks: '9' });
    },
  );

  it.each([
    [401, 'unauthorized', [{ status: 401 }, { status: 401 }]],
    [429, 'rate_limited', [{ status: 429 }]],
  ] as const)(
    'pauses every link for an hour after a %i for the whole account and keeps the count',
    async (_status, reason, failures) => {
      const target = await publishOne(`clicks-${reason}`);
      const first = hoursAfter(target, 1);
      const at = first.add({ hours: 2 });
      await connectDub();
      await addLinks(target, 'one', 'two');
      await setLink('one', { clicks_due_at: date(first.subtract({ minutes: 2 })) });
      await setLink('two', { clicks_due_at: date(first.subtract({ minutes: 1 })) });
      server.reply(counted('one', 1), counted('two', 1));
      expect(await pull(first)).toMatchObject({ read: 2 });
      server.reset();
      server.reply(...failures);
      expect(await pull(at)).toEqual({ read: 0, postponed: 0, stopped: 1, failed: 0 });
      expect(server.calls).toHaveLength(failures.length);
      for (const id of ['one', 'two']) {
        expect(await linkRow(id)).toEqual({
          clicks: '1',
          readAt: date(first),
          dueAt: date(at.add({ hours: 1 })),
        });
      }
      expect(logs.join('')).toContain(reason);
      expect(logs.join('')).not.toContain(KEY);
    },
  );

  it('reads a healthy link behind a full run of links the shortener forbids', async () => {
    const target = await publishOne('clicks-forbidden');
    const at = hoursAfter(target, 1);
    await connectDub();
    const forbidden = Array.from({ length: 30 }, (_, index) => `f${index}`);
    await addLinks(target, ...forbidden, 'fine');
    await setLink('fine', { clicks_due_at: date(at) });
    server.reply({ status: 403 }, { body: [] }, ...forbidden.slice(1).map(() => ({ status: 403 })));
    expect(await pull(at)).toEqual({ read: 0, postponed: 30, stopped: 0, failed: 0 });
    server.reply(counted('fine', 6));
    expect(await pull(at.add({ minutes: 15 }))).toMatchObject({ read: 1, postponed: 0 });
    expect(server.calls).toHaveLength(32);
    expect(await linkRow('fine')).toMatchObject({ clicks: '6' });
  });

  it('pauses without a request when the stored key cannot be opened', async () => {
    const target = await publishOne('clicks-sealed');
    const at = hoursAfter(target, 1);
    await connectDub();
    await addLinks(target, 'sealed');
    await owner.withActor(SYSTEM, async (trx) => {
      const result = await trx
        .updateTable('link_shorteners')
        .set({ key_ciphertext: Buffer.alloc(32) })
        .executeTakeFirst();
      expect(Number(result.numUpdatedRows)).toBe(1);
    });
    expect(await pull(at)).toMatchObject({ read: 0, stopped: 1 });
    expect(server.calls).toEqual([]);
    expect(await linkRow('sealed')).toMatchObject({ dueAt: date(at.add({ hours: 1 })) });
  });

  it.each([
    ['answers 503 for', { status: 503 }],
    ['is too slow for', { error: new EgressError('timeout', 'slow') }],
  ] as const)(
    'keeps reading the other links while the shortener %s several older ones',
    async (_name, failure) => {
      const target = await publishOne('clicks-broken');
      const start = hoursAfter(target, 1);
      await connectDub();
      const broken = ['b1', 'b2', 'b3', 'b4'];
      await addLinks(target, ...broken, 'fine');
      for (const id of broken) {
        await setLink(id, { clicks_due_at: date(start.subtract({ hours: 1 })) });
      }
      await setLink('fine', { clicks_due_at: date(start) });
      for (let hour = 0; hour < 13; hour++) {
        const at = start.add({ hours: hour });
        if (hour % 6 === 0) server.reply(...broken.map(() => failure));
        server.reply(counted('fine', hour));
        expect(await pull(at)).toMatchObject({
          read: 1,
          postponed: hour % 6 === 0 ? 4 : 0,
          stopped: 0,
        });
        expect(await linkRow('fine')).toMatchObject({ clicks: String(hour), readAt: date(at) });
      }
    },
  );

  it('leaves the links due when the workspace runs out of time', async () => {
    const target = await publishOne('clicks-slow');
    await connectDub();
    await addLinks(target, 'slow');
    server.reply({ hang: true });
    expect(await pull(hoursAfter(target, 1), 50)).toMatchObject({ read: 0, stopped: 0 });
    expect(await linkRow('slow')).toEqual({ clicks: null, readAt: null, dueAt: null });
  });
});

describe('the click count route', () => {
  it('shows the total and when it was read, null before the first read', async () => {
    const target = await publishOne('clicks-route');
    const at = hoursAfter(target, 1);
    await connectDub();
    await addLinks(target, 'read', 'unread');
    await setLink('unread', { clicks_due_at: date(at.add({ hours: 1 })) });
    server.reply(counted('read', 12));
    await pull(at);
    const path = `posts/${target.post.id}/short-links/clicks`;
    const reply = await call('GET', path, viewerAuth);
    expect(reply.status).toBe(200);
    const { links } = (await reply.json()) as { links: { destinationId: string }[] };
    expect(links).toHaveLength(2);
    expect(links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          shortUrl: 'https://dub.sh/read',
          clicks: 12,
          readAt: date(at).toISOString(),
        }),
        expect.objectContaining({
          longUrl: 'https://blog.example.test/unread',
          clicks: null,
          readAt: null,
        }),
      ]),
    );
    expect(decodePublicId('destination', links[0]?.destinationId ?? '')).toBe(target.destinationId);
  });

  it('needs analytics:read, which posts:read alone does not give', async () => {
    const target = await publishOne('clicks-client');
    const path = `posts/${target.post.id}/short-links`;
    const reader = await insertGrant({ scopes: ['posts:read'] });
    expect((await call('GET', path, reader)).status).toBe(200);
    expect((await call('GET', `${path}/clicks`, reader)).status).toBe(403);
  });

  it('leaves out the links of another post and links that are not ready', async () => {
    const target = await publishOne('clicks-own');
    const other = await publishOne('clicks-other');
    await addLinks(target, 'own');
    await addLinks(other, 'other');
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .insertInto('short_links')
        .values({
          workspace_id: workspaceId,
          destination_id: target.destinationId,
          url_sha256: linkHash('waiting'),
          long_url: 'https://blog.example.test/waiting',
          target: 'https://blog.example.test/waiting',
        })
        .execute(),
    );
    const reply = await call('GET', `posts/${target.post.id}/short-links/clicks`, ownerAuth);
    const { links } = (await reply.json()) as { links: { shortUrl: string }[] };
    expect(links.map((link) => link.shortUrl)).toEqual(['https://dub.sh/own']);
  });

  it('refuses a grant for another channel and does not find a deleted post', async () => {
    const target = await publishOne('clicks-scope');
    const elsewhere = await publishOne('clicks-elsewhere');
    const path = `posts/${target.post.id}/short-links/clicks`;
    const scopes = ['analytics:read'];
    const own = await insertGrant({ scopes, accounts: [target.channel] });
    const foreign = await insertGrant({ scopes, accounts: [elsewhere.channel] });
    expect((await call('GET', path, own)).status).toBe(200);
    expect((await call('GET', path, foreign)).status).toBe(403);
    await owner.withActor(SYSTEM, async (trx) => {
      const result = await trx
        .updateTable('posts')
        .set({ deleted_at: new Date() })
        .where('id', '=', decodePublicId('post', target.post.id) ?? '')
        .executeTakeFirst();
      expect(Number(result.numUpdatedRows)).toBe(1);
    });
    expect((await call('GET', path, own)).status).toBe(404);
  });
});
