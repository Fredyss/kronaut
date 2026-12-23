import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { fillEvergreen } from '../../../actors/evergreen/fill.ts';
import { advanceSeries } from '../../../actors/series/advance.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  type Auth,
  call,
  create,
  db,
  draft,
  fetched,
  insertAccount,
  insertGrant,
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
  workspaceId,
} from '../testing.ts';

const logger = pino({ level: 'silent' });
const START = Temporal.Instant.from('2027-01-04T06:00:00Z');
let now = START;
let test: TestDatabase;
let approver: Member;
let key: Auth;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
  approver = await addMember('approver', true);
  key = await insertGrant({
    scopes: ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
  });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  now = START;
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
});

const env = () => ({ db, logger, providers, now: () => now });

const daily = {
  mode: 'instant',
  scheduleLocal: '2027-01-05T09:00',
  scheduleTz: TZ,
  repeat: { freq: 'daily' },
};

async function nextRepeat(post: PostDto) {
  now = Temporal.Instant.from('2027-01-05T08:00:00Z');
  await advanceSeries(env());
  await advanceSeries(env());
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('posts')
      .select(['agent_dirty', 'publish_summary'])
      .where('series_id', '=', decodePublicId('series', post.seriesId ?? ''))
      .orderBy('created_at')
      .orderBy('id')
      .execute(),
  );
  return rows[1];
}

async function channelWithQueue(name: string): Promise<string> {
  const channel = await insertAccount(name, workspaceId);
  const queue = { timezone: TZ, slots: [{ weekday: 1, time: '17:00' }] };
  expect((await call('PUT', `channels/${channel}/queue`, ownerAuth, queue)).status).toBe(200);
  return channel;
}

async function evergreenCopies(post: PostDto) {
  return await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('evergreen_runs as r')
      .innerJoin('posts as c', 'c.id', 'r.copy_post_id')
      .select(['c.agent_dirty', 'c.publish_summary'])
      .where('r.evergreen_post_id', '=', internal(post.id))
      .execute(),
  );
}

it('asks for an approval of an evergreen copy of a rejected agent post', async () => {
  const channel = await channelWithQueue('agent-evergreen');
  const post = await requested(await create(key, draft(channel)), {}, key);
  await decided(await openRequestOf(post), 'reject', approver.auth);
  expect((await call('PUT', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(200);
  await fillEvergreen(env());
  expect(await evergreenCopies(post)).toEqual([
    { agent_dirty: true, publish_summary: 'in_review' },
  ]);
});

it('copies no evergreen post while a key is editing it', async () => {
  const channel = await channelWithQueue('agent-editing');
  const post = await create(ownerAuth, draft(channel));
  expect((await call('PUT', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(200);
  await owner.withActor(SYSTEM, async (trx) => {
    await trx
      .updateTable('posts')
      .set({ agent_dirty: true })
      .where('id', '=', internal(post.id))
      .execute();
    await fillEvergreen(env());
  });
  expect(await evergreenCopies(post)).toEqual([]);
  await fillEvergreen(env());
  expect(await evergreenCopies(post)).toEqual([
    { agent_dirty: true, publish_summary: 'in_review' },
  ]);
});

it('asks for an approval of the repeat after a rejected agent post', async () => {
  const { mode: _mode, repeat, ...schedule } = daily;
  const post = await requested(await create(key, draft()), { schedule, repeat });
  await decided(await openRequestOf(post), 'reject', approver.auth);
  const repeated = await nextRepeat(await fetched(post));
  expect(repeated).toEqual({ agent_dirty: true, publish_summary: 'in_review' });
});

it('marks a repeat made in a key’s name, though a person wrote the post', async () => {
  const post = await requested(await create(ownerAuth, draft()), {
    schedule: { scheduleLocal: daily.scheduleLocal, scheduleTz: TZ },
  });
  await decided(await openRequestOf(post), 'approve', approver.auth);
  const response = await scheduleCall(await fetched(post), daily, key);
  expect(response.status).toBe(200);
  const repeated = await nextRepeat((await response.json()) as PostDto);
  expect(repeated).toEqual({ agent_dirty: true, publish_summary: 'in_review' });
});
