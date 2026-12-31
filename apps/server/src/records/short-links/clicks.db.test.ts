import { decodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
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
  viewerAuth,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { testBrokerClient } from '../../testing/broker.ts';
import {
  hoursAfter,
  type Published,
  publishOne,
  publishWaiting,
  startAnalytics,
  stopAnalytics,
} from '../analytics/testing.ts';
import { pullClicks } from './click-sweep.ts';
import { linkHash } from './target.ts';
import { dubLink, type ShortenerReply, type ShortenerServer, shortenerServer } from './testing.ts';

const KEY = 'dub_CANARY_clicks_51ab';
const server = shortenerServer();
const logs: string[] = [];
const logger = pino({ level: 'info' }, { write: (line: string) => void logs.push(line) });
let test: TestDatabase;
let brokerDb: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
  await startAnalytics(test, server);
});

afterAll(async () => {
  await stopAnalytics();
  await brokerDb?.destroy();
  await test?.stop();
});

afterEach(async () => {
  server.reset();
  await owner.withActor(SYSTEM, async (trx) => {
    await trx.deleteFrom('short_links').execute();
    await trx.deleteFrom('link_shorteners').execute();
  });
  expect(logs.splice(0).join('')).not.toContain(KEY);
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

async function unpublish(target: Published) {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const result = await trx
      .updateTable('post_destinations')
      .set({ state: 'scheduled', published_at: null })
      .where('id', '=', target.destinationId)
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

function answering(reply: (id: string) => ShortenerReply): ShortenerServer {
  const scripted = shortenerServer();
  return {
    ...scripted,
    request(url, init) {
      scripted.reply(reply(new URL(String(url)).searchParams.get('linkId') ?? ''));
      return scripted.request(url, init);
    },
  };
}

// The clock moves with every read, as a real one does.
async function pullWith(http: ShortenerServer, at: Temporal.Instant) {
  let seconds = 0;
  const now = () => at.add({ seconds: seconds++ });
  const broker = testBrokerClient(brokerDb, { keyring, logger, now, shortenerHttp: http });
  await pullClicks({ db, broker, logger });
}

async function pull(at: Temporal.Instant, budgetMs?: number) {
  const options = { keyring, logger, now: () => at, shortenerHttp: server };
  const broker = testBrokerClient(
    brokerDb,
    budgetMs === undefined ? options : { ...options, linkBudgetMs: budgetMs },
  );
  return JSON.parse(await pullClicks({ db, broker, logger })) as Record<string, number>;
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
        dueAt: date(at.add({ hours: wait }).subtract({ minutes: 5 })),
      });
      expect(await pull(at.add({ minutes: 45 }))).toMatchObject({ read: 0 });
    }
    expect(server.calls).toHaveLength(3);
  });

  it('reads for the last time in the first 90 days, whatever state the post is left in', async () => {
    const target = await publishOne('clicks-old');
    await connectDub();
    await addLinks(target, 'old');
    server.reply(counted('old', 6));
    expect(await pull(hoursAfter(target, 90 * 24 - 1))).toMatchObject({ read: 1 });
    expect(await pull(hoursAfter(target, 92 * 24))).toMatchObject({ read: 0 });
    expect(server.calls).toHaveLength(1);
  });

  it('counts from the main post on, while a later part still waits', async () => {
    const target = await publishWaiting('clicks-waiting');
    await connectDub();
    await addLinks(target, 'waiting');
    server.reply(counted('waiting', 4));
    expect(await pull(hoursAfter(target, 1))).toMatchObject({ read: 1 });
    const reply = await call('GET', `posts/${target.post.id}/short-links/clicks`, ownerAuth);
    expect(await reply.json()).toMatchObject({ links: [{ clicks: 4 }] });
  });

  it('asks nothing for a post that is not live, or without a shortener', async () => {
    const target = await publishOne('clicks-idle');
    await addLinks(target, 'idle');
    expect(await pull(hoursAfter(target, 1))).toMatchObject({ read: 0, stopped: 0 });
    await connectDub();
    await unpublish(target);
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

  it('stops for a refused key, keeps the counts and reads on once the key works again', async () => {
    const target = await publishOne('clicks-refused');
    const at = hoursAfter(target, 3);
    const read = { clicks: '1', readAt: date(at.subtract({ hours: 2 })) };
    await connectDub();
    await addLinks(target, 'one', 'two');
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('short_links')
        .set({ clicks: 1, clicks_read_at: read.readAt, clicks_due_at: date(at) })
        .execute(),
    );
    await setLink('one', { clicks_due_at: date(at.subtract({ minutes: 1 })) });
    server.reply({ status: 401 }, { status: 401 });
    expect(await pull(at)).toEqual({ read: 0, postponed: 0, stopped: 1, failed: 0 });
    expect(server.calls).toHaveLength(2);
    expect(await linkRow('one')).toMatchObject(read);
    expect(await linkRow('two')).toEqual({ ...read, dueAt: date(at) });
    expect(logs.join('')).toContain('unauthorized');
    server.reply(counted('one', 2), counted('two', 2));
    expect(await pull(at.add({ minutes: 15 }))).toMatchObject({ read: 2, stopped: 0 });
  });

  it.each([
    ['answers 429', { status: 429 }],
    ['answers 503', { status: 503 }],
    ['times out', { error: new EgressError('timeout') }],
  ])('stops after one forbidden link when the key check %s', async (_name, check) => {
    const target = await publishOne('clicks-unknown');
    const at = hoursAfter(target, 1);
    await connectDub();
    await addLinks(target, 'one', 'two');
    await setLink('one', { clicks_due_at: date(at.subtract({ minutes: 1 })) });
    await setLink('two', { clicks_due_at: date(at) });
    server.reply({ status: 401 }, check);
    expect(await pull(at)).toEqual({ read: 0, postponed: 1, stopped: 1, failed: 0 });
    expect(server.calls).toHaveLength(2);
    expect(await linkRow('one')).toMatchObject({ dueAt: date(at.add({ hours: 24 })) });
    expect(await linkRow('two')).toMatchObject({ dueAt: date(at) });
  });

  it('leaves a forbidden link due when time runs out during the key check', async () => {
    const target = await publishOne('clicks-late');
    await connectDub();
    await addLinks(target, 'late');
    server.reply({ status: 403 }, { hang: true });
    expect(await pull(hoursAfter(target, 1), 50)).toMatchObject({ postponed: 0, stopped: 0 });
    expect(await linkRow('late')).toMatchObject({ dueAt: null });
  });

  it('reads every link in turn when the shortener allows two reads a run', async () => {
    const target = await publishOne('clicks-quota');
    await connectDub();
    const ids = ['q1', 'q2', 'q3', 'q4'];
    await addLinks(target, ...ids);
    const start = hoursAfter(target, 1);
    const answers = { left: 0 };
    const limited = answering((id) => (answers.left-- > 0 ? counted(id, 5) : { status: 429 }));
    for (let run = 0; run < 30; run++) {
      answers.left = 2;
      await pullWith(limited, start.add({ minutes: 15 * run }));
    }
    for (const id of ids) expect(await linkRow(id)).toMatchObject({ clicks: '5' });
  });

  it('ends the run after one 429 and moves back only that link', async () => {
    const target = await publishOne('clicks-429-stop');
    const at = hoursAfter(target, 1);
    await connectDub();
    await addLinks(target, 'one', 'two');
    await setLink('one', { clicks_due_at: date(at.subtract({ minutes: 1 })) });
    await setLink('two', { clicks_due_at: date(at) });
    server.reply({ status: 429 });
    expect(await pull(at)).toEqual({ read: 0, postponed: 1, stopped: 1, failed: 0 });
    expect(server.calls).toHaveLength(1);
    expect(await linkRow('one')).toMatchObject({ dueAt: date(at.add({ hours: 6 })) });
    expect(await linkRow('two')).toMatchObject({ dueAt: date(at) });
  });

  it('reads a ready link past a full run of links that are not ready', async () => {
    const target = await publishOne('clicks-not-ready');
    const at = hoursAfter(target, 1);
    await connectDub();
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .insertInto('short_links')
        .values(
          Array.from({ length: 30 }, (_, index) => ({
            workspace_id: workspaceId,
            destination_id: target.destinationId,
            url_sha256: linkHash(`waiting-${index}`),
            long_url: `https://blog.example.test/waiting-${index}`,
            target: `https://blog.example.test/waiting-${index}`,
          })),
        )
        .execute(),
    );
    await addLinks(target, 'ready');
    await setLink('ready', { clicks_due_at: date(at) });
    server.reply(counted('ready', 4));
    expect(await pull(at)).toMatchObject({ read: 1 });
  });

  it('keeps reading the others while one link always answers 429', async () => {
    const target = await publishOne('clicks-one-429');
    await connectDub();
    await addLinks(target, 'bad', 'g1', 'g2');
    const reads = new Map<string, number>();
    const server429 = answering((id) => {
      if (id === 'bad') return { status: 429 };
      reads.set(id, (reads.get(id) ?? 0) + 1);
      return counted(id, 1);
    });
    const start = hoursAfter(target, 1);
    for (let run = 0; run < 48; run++) await pullWith(server429, start.add({ minutes: 15 * run }));
    expect(reads.get('g1')).toBeGreaterThanOrEqual(11);
    expect(reads.get('g2')).toBeGreaterThanOrEqual(11);
  });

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

  it('makes no request when the stored key cannot be opened', async () => {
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
      const mixed = answering((id) => (id === 'fine' ? counted('fine', 7) : failure));
      for (let hour = 0; hour < 13; hour++) {
        const at = start.add({ hours: hour });
        await pullWith(mixed, at);
        const { readAt } = await linkRow('fine');
        expect(readAt?.getTime()).toBeGreaterThanOrEqual(at.epochMilliseconds);
      }
      expect(mixed.calls).toHaveLength(13 + 2 * broken.length);
    },
  );

  it.each([
    ['is down', { kind: 'not_started' }, { broker: 'down' }],
    ['goes away', { kind: 'unknown' }, { read: 0, failed: 1 }],
  ] as const)('leaves every link due while the broker %s', async (_name, lost, counts) => {
    await connectDub();
    const target = await publishOne(`clicks-broker-${lost.kind}`);
    await addLinks(target, lost.kind);
    const before = await linkRow(lost.kind);
    const pong = { kind: 'answer', answer: { version: 'test' } as never } as const;
    const call = async (name: string) => (name === 'ping' && lost.kind === 'unknown' ? pong : lost);
    const run = pullClicks({ db, logger, broker: { call } }).catch((err: Error) => err.message);
    expect(JSON.parse(await run)).toMatchObject(counts);
    expect(await linkRow(lost.kind)).toEqual(before);
  });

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

  it('leaves out the links of another post, links that are not ready and posts that are not out', async () => {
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
    const path = `posts/${target.post.id}/short-links/clicks`;
    const reply = await call('GET', path, ownerAuth);
    const { links } = (await reply.json()) as { links: { shortUrl: string }[] };
    expect(links.map((link) => link.shortUrl)).toEqual(['https://dub.sh/own']);
    await unpublish(target);
    expect(await (await call('GET', path, ownerAuth)).json()).toEqual({ links: [] });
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
