import { decodePublicId } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { recomputeTimes } from '../../flow/posts/schedule/tz-recompute.ts';
import {
  CLI,
  call,
  create,
  db,
  draft,
  insertAccount,
  owner,
  ownerAuth,
  providers,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { fillEvergreen } from '../evergreen/fill.ts';
import { feedCheckTask } from '../rss-feeds/check.ts';
import { pollFeeds } from '../rss-feeds/poll.ts';
import {
  createdFeed,
  entries,
  feedId,
  feedRow,
  feedServer,
  itemRows,
  queueSlots,
  rssOf,
} from '../rss-feeds/testing.ts';
import { advanceSeries } from '../series/advance.ts';

const logger = pino({ level: 'silent' });
const NOW = Temporal.Instant.from('2027-01-04T06:00:00Z');
const feeds = feedServer();
let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => NOW, feeds);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function setClosed(closed: boolean): Promise<void> {
  const at = closed ? sql`now()` : sql`null`;
  await owner.withActor(CLI, (trx) =>
    sql`update workspaces set deletion_requested_at = ${at} where id = ${workspaceId}`.execute(trx),
  );
}

afterEach(() => setClosed(false));

// The run has seen an open workspace when an owner closes it.
function closingAfterTheCheck(): Database {
  let checked = false;
  return {
    ...db,
    async withTenant(id, actor, fn) {
      const result = await db.withTenant(id, actor, fn);
      if (!checked) {
        checked = true;
        await setClosed(true);
      }
      return result;
    },
  };
}

const late = () => ({ db: closingAfterTheCheck(), logger, providers, now: () => NOW });

async function postCount(): Promise<number> {
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('posts').select('id').where('workspace_id', '=', workspaceId).execute(),
  );
  return rows.length;
}

describe('a run that is under way when the workspace closes', () => {
  it('leaves a series active, and its next post for later', async () => {
    const post = await create(ownerAuth, draft(await insertAccount('late series')));
    const answer = await scheduleCall(post, {
      mode: 'instant',
      scheduleLocal: '2027-01-05T09:00',
      scheduleTz: TZ,
      repeat: { freq: 'daily' },
    });
    const { seriesId } = (await answer.json()) as { seriesId: string };
    const before = await postCount();
    expect(JSON.parse(await advanceSeries(late()))).toMatchObject({ checked: 0, paused: 0 });
    expect(await postCount()).toBe(before);
    const series = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('post_series')
        .select(['state', 'state_reason'])
        .where('id', '=', decodePublicId('series', seriesId) ?? '')
        .executeTakeFirstOrThrow(),
    );
    expect(series).toEqual({ state: 'active', state_reason: null });
  });

  it('keeps an evergreen post in the pool and fills no slot', async () => {
    const channel = await insertAccount('late evergreen');
    await queueSlots(channel, [[1, '17:00']]);
    const post = await create(ownerAuth, draft(channel));
    expect((await call('PUT', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(200);
    const before = await postCount();
    const counts = JSON.parse(await fillEvergreen(late()));
    expect(counts).toMatchObject({ channels: 1, slots: 0, removed: 0, failed: 0 });
    expect(await postCount()).toBe(before);
    await setClosed(false);
    expect(
      JSON.parse(await fillEvergreen({ db, logger, providers, now: () => NOW })),
    ).toMatchObject({ scheduled: 1 });
  });

  it('posts nothing from a feed that it has just fetched, and does not pause it', async () => {
    const channel = await insertAccount('late feed');
    await queueSlots(channel, [[2, '17:00']]);
    feeds.reply({ body: rssOf(entries('late', 2)) });
    const feed = await createdFeed({ channelIds: [channel], mode: 'queue' });
    feeds.reply({ body: rssOf(entries('late', 3)) });
    const before = await postCount();
    const items = await itemRows(feed.id);
    await feedCheckTask({ ...late(), http: feeds })(
      { workspaceId, id: feedId(feed.id) },
      {} as JobHelpers,
    );
    expect(await postCount()).toBe(before);
    expect(await itemRows(feed.id)).toEqual(items);
    expect(await feedRow(feed.id)).toMatchObject({ state: 'active', paused_reason: null });
    expect(JSON.parse(await pollFeeds(late()))).toEqual({ queued: 0, collected: 0, failed: 0 });
  });

  it('moves no scheduled time', async () => {
    const post = await create(ownerAuth, draft(await insertAccount('late move')));
    await scheduleCall(post, {
      mode: 'instant',
      scheduleLocal: '2027-01-05T09:00',
      scheduleTz: TZ,
    });
    expect(await recomputeTimes(closingAfterTheCheck(), logger, '1999z')).toContain('checked 0');
    expect(await recomputeTimes(db, logger, '1999z')).toContain('checked 0');
    await setClosed(false);
    expect(await recomputeTimes(db, logger, '1999z')).not.toContain('checked 0');
  });
});
