import { randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import type { Database, TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  CLI,
  call,
  db,
  doc,
  insertAccount,
  internal,
  owner,
  ownerAuth,
  providers,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  VIDEO_PROVIDER,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { addMember, decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { lockWaiters, whileHeld } from '../../testing/lock-wait.ts';
import { checkFeed } from './check.ts';
import {
  addAdmin,
  createdFeed,
  entries,
  feedCall,
  feedId,
  feedRow,
  feedServer,
  itemRows,
  queueSlots,
  rssOf,
} from './testing.ts';

const silent = pino({ level: 'silent' });
const NOW = Temporal.Instant.from('2055-01-04T06:00:00Z');
const LATER = NOW.add({ minutes: 10 });
const feeds = feedServer();
let test: TestDatabase;
let approver: Awaited<ReturnType<typeof addMember>>;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, silent, () => NOW, feeds);
  approver = await addMember('rss-locks-approver', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  feeds.reset();
  await setPolicy({ mode: 'required', allow_self_approval: false, reschedule_tolerance_min: 0 });
});

function check(feed: { id: string }, { at = LATER, on = db, logger = silent } = {}) {
  const deps = { db: on, logger, providers, now: () => at, http: feeds };
  return checkFeed(deps, { workspaceId, id: feedId(feed.id) });
}

async function insertVideo(): Promise<string> {
  const { id } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: workspaceId, kind: 'video', state: 'ready', mime: 'video/mp4' },
        ...{ storage_key: randomBytes(32).toString('hex'), sha256: randomBytes(32), bytes: 10 },
        ...{ width: 100, height: 100, duration_ms: 1000, frame_rate_milli: 30_000 },
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return id;
}

const lockedVideo = (id: string) => (trx: TenantDb) =>
  trx.selectFrom('media_assets').select('id').where('id', '=', id).forUpdate();

const hold = (id: string) => (trx: TenantDb) => lockedVideo(id)(trx).execute();

async function isHeld(id: string): Promise<boolean> {
  const rows = await owner.withActor(SYSTEM, (trx) => lockedVideo(id)(trx).skipLocked().execute());
  return rows.length === 0;
}

async function queuedChannel(label: string): Promise<string> {
  const channel = await insertAccount(label, workspaceId, VIDEO_PROVIDER);
  await queueSlots(channel, [
    [1, '09:00'],
    [1, '12:00'],
  ]);
  return channel;
}

async function outcomes(feed: { id: string }): Promise<string[]> {
  return (await itemRows(feed.id)).map((row) => row.outcome);
}

async function readPost(postId: string | null | undefined): Promise<PostDto> {
  const path = `posts/${encodePublicId('post', postId ?? '')}`;
  return (await (await call('GET', path, ownerAuth)).json()) as PostDto;
}

async function approve(post: PostDto): Promise<void> {
  await decided(await openRequestOf(post), 'approve', approver.auth);
}

// Two items that somebody gave a video each, the older one the video with the higher id, and that were approved then.
async function approvedWithVideos(label: string, auth = ownerAuth) {
  const channel = await queuedChannel(label);
  feeds.reply({ body: rssOf([]) });
  const feed = await createdFeed({ channelIds: [channel], mode: 'queue' }, auth);
  const listed = { body: rssOf(entries(label, 2)) };
  feeds.reply(listed, listed);
  await check(feed, { at: NOW });
  const [low = '', high = ''] = [await insertVideo(), await insertVideo()].sort();
  const [ofFirst, ofSecond] = [high, low];
  const [first, second] = await itemRows(feed.id);
  for (const [row, video] of [
    [first, ofFirst],
    [second, ofSecond],
  ] as const) {
    const post = await readPost(row?.post_id);
    const edit = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      items: [{ doc: doc('S videom'), media: [{ mediaId: encodePublicId('media', video) }] }],
    });
    expect(edit.status).toBe(200);
    await approve(await requested((await edit.json()) as PostDto));
  }
  return { feed, ofFirst, ofSecond, second: await readPost(second?.post_id) };
}

const AT = { scheduleLocal: '2055-01-06T08:15:00', scheduleTz: TZ };

describe('the approved posts of a feed', () => {
  // The run that goes on after something else happened between its first post and its second.
  function between(feed: { id: string }, act: () => Promise<unknown>): Database {
    let done = false;
    return {
      ...db,
      async withTenant(...args) {
        const result = await db.withTenant(...args);
        if (!done && (await outcomes(feed))[0] === 'scheduled') {
          done = true;
          await act();
        }
        return result;
      },
    };
  }

  it('are scheduled one by one, so the video of one is free while the run waits for another', async () => {
    const { feed, ofFirst, ofSecond } = await approvedWithVideos('one-by-one');
    const run = () => check(feed);
    await whileHeld(owner, hold(ofSecond), run, async () => {
      expect(await outcomes(feed)).toEqual(['scheduled', 'requested']);
      expect(await isHeld(ofFirst)).toBe(false);
    });
    expect(await outcomes(feed)).toEqual(['scheduled', 'scheduled']);
  });

  it('wait for an answer again once a person pauses the feed between them', async () => {
    const { feed } = await approvedWithVideos('paused-between');
    const on = between(feed, async () => {
      expect((await feedCall('PATCH', `/${feed.id}`, { paused: true })).status).toBe(200);
    });
    expect(await check(feed, { on })).toBe('skipped');
    expect(await outcomes(feed)).toEqual(['scheduled', 'requested']);
  });

  it('keep the first one when the owner of the feed is lost before the second', async () => {
    const admin = await addAdmin('locks-admin');
    const { feed } = await approvedWithVideos('lost-between', admin.auth);
    const on = between(feed, () =>
      owner.withActor(CLI, (trx) =>
        trx
          .updateTable('memberships')
          .set({ role: 'viewer' })
          .where('user_id', '=', admin.id)
          .execute(),
      ),
    );
    expect(await check(feed, { on })).toBe('paused');
    expect(await outcomes(feed)).toEqual(['scheduled', 'requested']);
    expect(await feedRow(feed.id)).toMatchObject({ state: 'paused', paused_reason: 'owner_lost' });
  });

  it('keep the time a person gives one while the run waits for that post', async () => {
    const { feed, ofSecond, second } = await approvedWithVideos('by-hand');
    let running: Promise<unknown> = Promise.resolve();
    const byHand = () => scheduleCall(second, { mode: 'instant', ...AT });
    const response = await whileHeld(owner, hold(ofSecond), byHand, async () => {
      running = check(feed);
      await vi.waitFor(async () => expect(await lockWaiters(owner)).toBe(2), { timeout: 10_000 });
    });
    expect(response.status).toBe(200);
    await running;
    expect(await outcomes(feed)).toEqual(['scheduled', 'scheduled']);
    expect(await readPost(internal(second.id))).toMatchObject(AT);
  });

  it('count together for the limit of one check', async () => {
    const channel = await queuedChannel('six-approved');
    feeds.reply({ body: rssOf([]) });
    const feed = await createdFeed({ channelIds: [channel], mode: 'queue' });
    const listed = { body: rssOf(entries('six', 6)) };
    feeds.reply(listed, listed, listed);
    await check(feed, { at: NOW });
    await check(feed, { at: NOW });
    const rows = await itemRows(feed.id);
    expect(rows).toHaveLength(6);
    for (const { post_id } of rows) await approve(await readPost(post_id));
    await check(feed);
    expect((await outcomes(feed)).toSorted()).toEqual(['requested', ...Array(5).fill('scheduled')]);
  });
});
