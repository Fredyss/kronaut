import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fillEvergreen } from '../../../actors/evergreen/fill.ts';
import { advanceSeries } from '../../../actors/series/advance.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { MAX_ATTEMPTS } from '../../../steps/publish/plan.ts';
import type { PostDto } from '../read/dto.ts';
import {
  CLI,
  call,
  create,
  db,
  doc,
  draft,
  fake,
  insertAccount,
  insertMedia,
  internal,
  owner,
  ownerAuth,
  providers,
  publishNow,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  store,
  TZ,
} from '../testing.ts';

const logger = pino({ level: 'silent' });
let test: TestDatabase;
let now = Temporal.Instant.from('2027-01-04T06:00:00Z');

interface Stated {
  readonly state: string;
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
  fake.fallback({ kind: 'publish' });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const task = () => ({ db, logger, providers, now: () => now });

// Marks the file and takes it off the disk; what it returns puts it back.
async function takeAway(media: string): Promise<() => Promise<void>> {
  const id = decodePublicId('media', media) ?? '';
  const { rows } = await owner.withActor(CLI, (trx) =>
    sql<{ storage_key: string }>`
      update media_assets set damaged_at = now() where id = ${id} returning storage_key`.execute(
      trx,
    ),
  );
  const key = rows[0]?.storage_key ?? '';
  const file = await store.open(key);
  if (file === null) throw new Error('the file was never there');
  const chunks: Buffer[] = [];
  for await (const chunk of file.stream) chunks.push(Buffer.from(chunk));
  await store.delete(key);
  return () => putBytes(store, key, Buffer.concat(chunks));
}

async function newest(post: PostDto, of: 'copies' | 'occurrences') {
  const id = internal(post.id);
  const posts =
    of === 'copies'
      ? sql`select copy_post_id from evergreen_runs where evergreen_post_id = ${id}`
      : sql`select id from posts where id <> ${id}
              and series_id = (select series_id from posts where id = ${id})`;
  const { rows } = await owner.withActor(SYSTEM, (trx) =>
    sql<{ id: string; state: string }>`
      select id, state from post_destinations where post_id in (${posts})
       order by created_at desc, id desc limit 1`.execute(trx),
  );
  return rows[0];
}

const items = (mediaId: string) => [{ doc: doc('Dookola'), media: [{ mediaId }] }];

// Both give the destination of the next post, scheduled while the file is away, and whether the plan goes on.
interface Plan {
  readonly next: () => Promise<{ id: string; state: string } | undefined>;
  readonly state: () => Promise<string>;
}

async function pool(media: string): Promise<Plan> {
  now = Temporal.Instant.from('2027-01-04T06:00:00Z');
  const channel = await insertAccount(`Pool ${media}`);
  const slots = [{ weekday: 1, time: '09:00' }];
  await call('PUT', `channels/${channel}/queue`, ownerAuth, { timezone: TZ, slots });
  const post = await create(ownerAuth, { ...draft(channel), items: items(media) });
  const path = `posts/${post.id}/evergreen`;
  expect((await call('PUT', path, ownerAuth, {})).status).toBe(200);
  return {
    async next() {
      await fillEvergreen(task());
      return await newest(post, 'copies');
    },
    state: async () => ((await (await call('GET', path, ownerAuth)).json()) as Stated).state,
  };
}

async function series(media: string): Promise<Plan> {
  now = Temporal.Instant.from('2027-01-04T06:00:00Z');
  const post = await create(ownerAuth, { ...draft(), items: items(media) });
  const first = { mode: 'instant', scheduleLocal: '2027-01-05T09:00', scheduleTz: TZ };
  const response = await scheduleCall(post, { ...first, repeat: { freq: 'daily' } });
  const { seriesId } = (await response.json()) as PostDto;
  return {
    async next() {
      now = Temporal.Instant.from('2027-01-05T08:00:00Z');
      await advanceSeries(task());
      await advanceSeries(task());
      return await newest(post, 'occurrences');
    },
    state: async () =>
      ((await (await call('GET', `series/${seriesId}`, ownerAuth)).json()) as Stated).state,
  };
}

const outcomeOf = (id: string) =>
  owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );

const noticesOf = (id: string) =>
  owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('notifications').select('kind').where('destination_id', '=', id).execute(),
  );

describe.each([
  ['an evergreen post', pool],
  ['a series', series],
])('%s whose file is away while its next post is scheduled', (_, plan) => {
  it('publishes that post when the file is back before it is due', async () => {
    const media = await insertMedia('ready');
    const { next, state } = await plan(media);
    const putBack = await takeAway(media);
    const { id = '', state: planned } = (await next()) ?? {};
    expect(planned).toBe('scheduled');
    await putBack();
    await publishNow(id);
    expect(await outcomeOf(id)).toMatchObject({ state: 'published' });
    expect(await state()).toBe('active');
  });

  it('fails that post with a notice when the file stays away, and goes on', async () => {
    const media = await insertMedia('ready');
    const { next, state } = await plan(media);
    await takeAway(media);
    const { id = '' } = (await next()) ?? {};
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set attempt_count = ${MAX_ATTEMPTS - 1} where id = ${id}`.execute(
        trx,
      ),
    );
    await publishNow(id);
    expect(await outcomeOf(id)).toEqual({ state: 'failed', state_reason: 'media_damaged' });
    expect(await noticesOf(id)).not.toEqual([]);
    expect(await state()).toBe('active');
  });
});
