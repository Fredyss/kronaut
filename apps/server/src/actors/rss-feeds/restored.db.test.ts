import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  CLI,
  db,
  insertAccount,
  owner,
  providers,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { addMember, decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { checkFeed } from './check.ts';
import {
  clearFeeds,
  createdFeed,
  type Entry,
  entries,
  feedCall,
  feedId,
  feedServer,
  itemRows,
  queueSlots,
  rssOf,
} from './testing.ts';

const logger = pino({ level: 'silent' });
const NOW = Temporal.Instant.from('2027-01-04T06:00:00Z');
const VALIDATORS = { etag: '"v1"', 'last-modified': 'Sat' };
const feeds = feedServer();
let test: TestDatabase;
let channel: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => NOW, feeds);
  channel = await insertAccount('rss-restored');
  await queueSlots(channel, [
    [1, '09:00'],
    [1, '12:00'],
    [1, '17:00'],
  ]);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(() => setPolicy({ mode: 'none', allow_self_approval: true }));

afterEach(async () => {
  feeds.reset();
  await clearFeeds();
  await release(false);
});

// Not the restore itself: that ends the session these tests save their feeds with.
async function pause(reason: 'restore_quarantine' | 'operator'): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('instance_state')
      .set({ publishing_paused: true, paused_reason: reason })
      .execute(),
  );
}

// A copy is marked first, which ends every session, so a new id counts as marked here already.
async function release(newId: boolean): Promise<void> {
  const { instance_id: known } = await owner.withActor(CLI, async (trx) => {
    await sql`insert into instance_state (instance_id) values (gen_random_uuid())
              on conflict do nothing`.execute(trx);
    return await trx.selectFrom('instance_state').select('instance_id').executeTakeFirstOrThrow();
  });
  const id = newId ? randomUUID() : known;
  if (newId) {
    await owner.withActor(CLI, (trx) =>
      trx.updateTable('instance_state').set({ marked_instance_id: id }).execute(),
    );
  }
  const operator = createDatabase({ connectionString: test.operatorUrl });
  try {
    await operator.withActor(CLI, (trx) =>
      sql`select instance_release(${id}::uuid, ${process.versions.tz})`.execute(trx),
    );
  } finally {
    await operator.destroy();
  }
}

type Feed = Awaited<ReturnType<typeof createdFeed>>;

async function queueFeed(old: readonly Entry[]): Promise<Feed> {
  await release(false);
  feeds.reply({ body: rssOf(old) });
  return await createdFeed({ channelIds: [channel], mode: 'queue' });
}

async function heldFeed(): Promise<Feed> {
  const feed = await queueFeed([]);
  await pause('restore_quarantine');
  await release(false);
  return feed;
}

function run(feed: Feed, at = NOW) {
  const job = { workspaceId, id: feedId(feed.id) };
  return checkFeed({ db, logger, providers, now: () => at, http: feeds }, job);
}

function check(feed: Feed, ...found: readonly Entry[]) {
  feeds.reply({ body: rssOf(found) });
  return run(feed);
}

async function outcomes(feed: Feed): Promise<string[]> {
  return (await itemRows(feed.id)).map((row) => row.outcome).toSorted();
}

async function moveFeed(feed: Feed): Promise<void> {
  const url = 'https://blog.example.test/moved.xml';
  expect((await feedCall('PATCH', `/${feed.id}`, { url })).status).toBe(200);
}

function askedWhatChanged(): boolean {
  return Object.keys(feeds.requests.at(-1)?.headers ?? {}).some((name) => name.startsWith('if-'));
}

async function failImports(): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    sql`update media_imports set state = 'failed', error = 'fetch_failed', url = null,
               finished_at = now()`.execute(trx),
  );
}

describe('RES-03 a feed after a restore', () => {
  it('keeps what appeared after the backup as drafts, then posts by itself again', async () => {
    const old = entries('old', 1);
    const feed = await queueFeed(old);
    await pause('restore_quarantine');
    await release(false);
    const lost = entries('lost', 2);
    expect(await check(feed, ...lost, ...old)).toBe('checked');
    expect(await outcomes(feed)).toEqual(['drafted', 'drafted', 'seen']);

    const fresh = entries('fresh', 1);
    expect(await check(feed, ...fresh, ...lost, ...old)).toBe('checked');
    expect(await outcomes(feed)).toEqual(['drafted', 'drafted', 'scheduled', 'seen']);
  });

  it('stays with drafts until it has caught up', async () => {
    const feed = await heldFeed();
    const lost = entries('lost', 6);
    await check(feed, ...lost);
    expect(await outcomes(feed)).toEqual(Array(5).fill('drafted'));
    await check(feed, ...lost);
    expect(await outcomes(feed)).toEqual(Array(6).fill('drafted'));
    await check(feed, ...entries('fresh', 1), ...lost);
    expect(await outcomes(feed)).toEqual([...Array(6).fill('drafted'), 'scheduled']);
  });

  it('keeps an item whose image was still being fetched as a draft too', async () => {
    const feed = await queueFeed([]);
    const [item] = entries('pictured', 1);
    await check(feed, { ...item, image: 'https://blog.example.test/a.jpg' });
    expect(await outcomes(feed)).toEqual(['fetching_media']);
    await pause('restore_quarantine');
    await release(false);
    await failImports();
    await check(feed, ...entries('pictured', 1));
    expect(await outcomes(feed)).toEqual(['drafted']);
  });

  it('stays with drafts while an image found after the restore is being fetched', async () => {
    const feed = await heldFeed();
    const [item] = entries('pictured', 1);
    await check(feed, { ...item, image: 'https://blog.example.test/a.jpg' });
    expect(await outcomes(feed)).toEqual(['fetching_media']);
    await failImports();
    await check(feed, ...entries('pictured', 1));
    expect(await outcomes(feed)).toEqual(['drafted']);
  });

  it.each(['before', 'after'])('schedules no item approved %s the release', async (when) => {
    await setPolicy({ mode: 'required', allow_self_approval: false });
    const approver = await addMember(`rss-restored-${when}`, true);
    const feed = await queueFeed([]);
    await check(feed, ...entries('asked', 1));
    expect(await outcomes(feed)).toEqual(['requested']);
    const [row] = await itemRows(feed.id);
    const post = { id: encodePublicId('post', row?.post_id ?? '') } as PostDto;
    const approve = async () => decided(await openRequestOf(post), 'approve', approver.auth);
    await pause('restore_quarantine');
    if (when === 'before') await approve();
    await release(false);
    await check(feed, ...entries('asked', 1));
    if (when === 'after') await approve();
    await check(feed, ...entries('asked', 1));
    expect(await outcomes(feed)).toEqual(['drafted']);
  });

  it('stays with drafts after a failed fetch and after an empty feed', async () => {
    const feed = await heldFeed();
    feeds.reply({ status: 500 });
    expect(await run(feed)).toBe('failed');
    expect(await check(feed)).toBe('checked');
    await check(feed, ...entries('lost', 1));
    expect(await outcomes(feed)).toEqual(['drafted']);
  });

  it.each(['checked', 'saved'])('fetches in full after an empty answer it %s', async (how) => {
    const feed = await heldFeed();
    feeds.reply({ body: rssOf([]), headers: VALIDATORS });
    if (how === 'checked') await run(feed);
    else await moveFeed(feed);
    await check(feed, ...entries('lost', 1));
    expect(askedWhatChanged()).toBe(false);
    expect(await outcomes(feed)).toEqual(['drafted']);
  });

  it('fetches in full after the release, whatever validators the backup held', async () => {
    const old = entries('old', 1);
    await release(false);
    feeds.reply({ body: rssOf(old), headers: VALIDATORS });
    const feed = await createdFeed({ channelIds: [channel], mode: 'queue' });
    await pause('restore_quarantine');
    await release(false);
    await check(feed, ...old);
    expect(askedWhatChanged()).toBe(false);
    feeds.reply({ body: rssOf(old), headers: VALIDATORS });
    await run(feed);
    await check(feed, ...old);
    expect(askedWhatChanged()).toBe(true);
  });

  it('posts by itself again once an image found after the restore is settled', async () => {
    const feed = await heldFeed();
    const [item] = entries('pictured', 1);
    const body = rssOf([{ ...item, image: 'https://blog.example.test/a.jpg' }]);
    feeds.reply({ body, headers: VALIDATORS });
    await run(feed);
    await failImports();
    feeds.reply({ body, headers: VALIDATORS });
    await run(feed);
    expect(askedWhatChanged()).toBe(false);
    await check(feed, ...entries('fresh', 1), ...entries('pictured', 1));
    expect(await outcomes(feed)).toEqual(['drafted', 'scheduled']);
  });

  it('posts by itself again after a new link whose items it has seen', async () => {
    const feed = await heldFeed();
    const old = entries('old', 1);
    feeds.reply({ body: rssOf(old), headers: VALIDATORS });
    await moveFeed(feed);
    await check(feed, ...old);
    expect(askedWhatChanged()).toBe(false);
    await check(feed, ...entries('fresh', 1), ...old);
    expect(await outcomes(feed)).toEqual(['scheduled', 'seen']);
  });

  it('learns nothing from a check that was under way at the release', async () => {
    const feed = await queueFeed([]);
    const before = async () => {
      await pause('restore_quarantine');
      await release(false);
    };
    feeds.reply({ status: 304, before });
    expect(await run(feed)).toBe('not_modified');
    await check(feed, ...entries('lost', 1));
    expect(await outcomes(feed)).toEqual(['drafted']);
  });

  it('gives up an item still retrying that is no longer in the feed', async () => {
    const feed = await heldFeed();
    const [gone, here] = [entries('gone', 1), entries('here', 1)];
    await check(feed, ...gone);
    await owner.withActor(CLI, (trx) =>
      sql`update rss_items set outcome = 'retrying', attempts = 1, post_id = null`.execute(trx),
    );
    await owner.withActor(CLI, (trx) => sql`update rss_feeds set restore_held = true`.execute(trx));
    await check(feed, ...here);
    await check(feed, ...gone, ...here);
    expect(await outcomes(feed)).toEqual(['drafted', 'failed']);
  });

  it('schedules nothing when the pause starts during the fetch', async () => {
    const feed = await queueFeed([]);
    const before = () => pause('restore_quarantine');
    feeds.reply({ body: rssOf(entries('lost', 1)), before });
    expect(await run(feed)).toBe('skipped');
    expect(await outcomes(feed)).toEqual([]);
  });

  it('does not count the pause as time the feed was failing', async () => {
    const feed = await queueFeed([]);
    feeds.reply({ status: 500 }, { status: 500 });
    expect(await run(feed)).toBe('failed');
    await pause('operator');
    await release(false);
    expect(await run(feed, NOW.add({ hours: 25 }))).toBe('failed');
  });

  it('is not checked while publishing is paused', async () => {
    const feed = await queueFeed([]);
    await pause('restore_quarantine');
    const before = feeds.requests.length;
    expect(await check(feed, ...entries('lost', 1))).toBe('skipped');
    expect(feeds.requests.length).toBe(before);
    expect(await outcomes(feed)).toEqual([]);
  });

  it('is held under a new instance id, and not after a pause of the operator', async () => {
    const copied = await queueFeed([]);
    await release(true);
    await check(copied, ...entries('copied', 1));
    expect(await outcomes(copied)).toEqual(['drafted']);
    feeds.reset();
    await clearFeeds();

    const paused = await queueFeed([]);
    await pause('operator');
    await release(false);
    await check(paused, ...entries('paused', 1));
    expect(await outcomes(paused)).toEqual(['scheduled']);
  });
});
