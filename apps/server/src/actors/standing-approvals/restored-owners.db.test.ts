import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  CLI,
  call,
  create,
  db,
  draft,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  providers,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { liftPauses, pauseGrants } from '../../testing/restore.ts';
import { fillEvergreen } from '../evergreen/fill.ts';
import { advanceSeries } from '../series/advance.ts';

const logger = pino({ level: 'silent' });
const MONDAY = Temporal.Instant.from('2027-01-04T06:00:00Z');
let now = MONDAY;
let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  now = MONDAY;
  await setPolicy({ mode: 'none', allow_self_approval: true });
});

const jobs = () => ({ db, logger, providers, now: () => now });

function agentKey(): Promise<Auth> {
  return insertGrant({
    scopes: ['channels:read', 'posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
  });
}

function copiesOf(postId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('evergreen_runs')
      .select('copy_post_id')
      .where('evergreen_post_id', '=', postId)
      .execute(),
  );
}

function occurrencesOf(seriesId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('posts').select('id').where('series_id', '=', seriesId).execute(),
  );
}

async function approve(copyId: string | null | undefined): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('sessions')
      .set({ reauthenticated_at: new Date(now.epochMilliseconds) })
      .where('user_id', '=', ownerId)
      .execute(),
  );
  const path = `posts/${encodePublicId('post', copyId ?? '')}`;
  const copy = (await (await call('GET', path, ownerAuth)).json()) as PostDto;
  await decided(await openRequestOf(copy), 'approve', ownerAuth);
}

it('RES-01 keeps an evergreen post whose key is paused, and copies it once the key is confirmed', async () => {
  const slots = [{ weekday: 1, time: '17:00' }];
  const queue = await call('PUT', `channels/${accountA}/queue`, ownerAuth, { timezone: TZ, slots });
  expect(queue.status).toBe(200);
  const auth = await agentKey();
  const post = await create(auth, draft(accountA));
  expect((await call('PUT', `posts/${post.id}/evergreen`, auth)).status).toBe(200);
  const state = async () => (await call('GET', `posts/${post.id}/evergreen`, ownerAuth)).json();
  const copies = () => copiesOf(internal(post.id));

  await pauseGrants(owner);
  await fillEvergreen(jobs());
  expect(await copies()).toEqual([]);
  expect(await state()).toMatchObject({ state: 'active' });

  await liftPauses(owner, ownerId);
  await fillEvergreen(jobs());
  const [copy, ...others] = await copies();
  expect(others).toEqual([]);
  await approve(copy?.copy_post_id);

  await pauseGrants(owner);
  await fillEvergreen(jobs());
  expect(await state()).toMatchObject({ state: 'active' });
  await liftPauses(owner, ownerId);
});

it('RES-01 keeps a series whose key is paused, and goes on once the key is confirmed', async () => {
  const auth = await agentKey();
  const post = await create(ownerAuth, draft(accountA));
  const scheduled = await scheduleCall(
    post,
    {
      mode: 'instant',
      scheduleLocal: '2027-01-08T09:00',
      scheduleTz: TZ,
      repeat: { freq: 'daily' },
    },
    ownerAuth,
  );
  const { seriesId } = (await scheduled.json()) as PostDto;
  const seriesRow = decodePublicId('series', seriesId ?? '') ?? '';
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('post_series')
      .set({ state: 'paused', state_reason: 'owner_lost' })
      .where('id', '=', seriesRow)
      .execute(),
  );
  expect((await call('POST', `series/${seriesId}/resume`, auth)).status).toBe(200);
  const state = async () => (await call('GET', `series/${seriesId}`, ownerAuth)).json();

  now = Temporal.Instant.from('2027-01-08T08:30:00Z');
  await pauseGrants(owner);
  await advanceSeries(jobs());
  expect(await state()).toMatchObject({ state: 'active', stateReason: null });
  expect(await occurrencesOf(seriesRow)).toHaveLength(1);

  await liftPauses(owner, ownerId);
  await advanceSeries(jobs());
  expect(await occurrencesOf(seriesRow)).toHaveLength(2);
});
