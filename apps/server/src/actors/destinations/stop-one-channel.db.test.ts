import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { auditsAbout } from '../../access/audit/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  accountB,
  call,
  create,
  doc,
  errorOf,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { insertSend } from '../../records/sends/testing.ts';
import { ok } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

// One channel sends one post at a time, so a row left in publishing would hold it for the next test.
afterEach(async () => {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations set state = 'verifying', state_reason = 'ambiguous_response',
        lease_until = null, version = version + 1 where state = 'publishing'`.execute(trx),
  );
});

const CLAIM = `state = 'publishing', state_reason = null, lease_until = now() + interval '2 minutes',
  claimed_attempt_id = gen_random_uuid()`;
const LIVE = `published_at = now(), remote_id = 'r-1'`;
const WAIT = `state = 'retry_wait', state_reason = 'part_waiting', lease_until = null,
  run_at = now() + interval '30 minutes', ${LIVE}`;
const VERIFY = `state = 'verifying', state_reason = 'ambiguous_response', lease_until = null`;

function rowOf(post: PostDto, account: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'version', 'state', 'cancel_requested_at'])
      .where('post_id', '=', internal(post.id))
      .where('social_account_id', '=', decodePublicId('socialAccount', account))
      .executeTakeFirstOrThrow(),
  );
}

async function move(post: PostDto, account: string, steps: readonly string[]): Promise<void> {
  const { id } = await rowOf(post, account);
  for (const step of steps) {
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set ${sql.raw(step)}, version = version + 1
          where id = ${id}`.execute(trx),
    );
  }
}

async function onBoth(): Promise<PostDto> {
  const post = await create(ownerAuth, {
    items: [{ doc: doc('Hlavný') }, { role: 'thread', doc: doc('Neskôr'), delayMinutes: 30 }],
    destinations: [accountA, accountB].map((accountId) => ({ accountId, publishType: 'post' })),
  });
  const at = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
  return await ok(await scheduleCall(post, at, ownerAuth));
}

async function asked(post: PostDto, account: string) {
  const { state, cancel_requested_at: at } = await rowOf(post, account);
  return [state, at !== null];
}

async function whoAsked(post: PostDto, account: string) {
  const { id } = await rowOf(post, account);
  const rows = await owner.withActor(SYSTEM, (trx) => auditsAbout(trx, id));
  return rows
    .filter(({ action }) => action === 'destination.cancel_requested')
    .map(({ actor_kind, surface }) => [actor_kind, surface]);
}

async function cancel(post: PostDto, account: string, auth: Auth = ownerAuth): Promise<Response> {
  const publicId = post.destinations.find(({ accountId }) => accountId === account)?.id;
  const { version } = await rowOf(post, account);
  return await call('POST', `posts/${post.id}/destinations/${publicId}/cancel`, auth, {
    expectedVersion: version,
  });
}

describe('stopping one channel of a post', () => {
  it('cancels a channel that is not live yet and leaves the part that waits on another', async () => {
    const post = await onBoth();
    await move(post, accountA, [CLAIM, WAIT]);

    await ok(await cancel(post, accountB));
    expect((await rowOf(post, accountB)).state).toBe('canceled');
    expect((await rowOf(post, accountA)).state).toBe('retry_wait');
  });

  it('leaves a channel that may be live to a person', async () => {
    const post = await onBoth();
    await move(post, accountA, [CLAIM, WAIT]);
    const { id } = await rowOf(post, accountB);
    await owner.withActor(SYSTEM, (trx) => insertSend(trx, id, { state: 'open' }));
    const key = await insertGrant({ scopes: ['posts:cancel'] });
    expect((await cancel(post, accountB, key)).status).toBe(403);
    expect((await rowOf(post, accountB)).state).toBe('scheduled');
    await ok(await cancel(post, accountB));
  });

  it('is refused while the post is live nowhere, in any state', async () => {
    const post = await onBoth();
    expect((await errorOf(await cancel(post, accountB))).code).toBe('conflict');
    await move(post, accountB, [CLAIM]);
    expect((await errorOf(await cancel(post, accountB))).code).toBe('conflict');
    expect(await rowOf(post, accountB)).toMatchObject({
      state: 'publishing',
      cancel_requested_at: null,
    });
  });

  it.each([
    ['publishing', [CLAIM]],
    ['verifying', [CLAIM, VERIFY]],
  ])('is remembered for a live channel alone while its part is %s', async (state, steps) => {
    const post = await onBoth();
    await move(post, accountA, [CLAIM, WAIT, ...steps]);

    await ok(await cancel(post, accountA));
    expect(await asked(post, accountA)).toEqual([state, true]);
    expect(await asked(post, accountB)).toEqual(['scheduled', false]);
    expect((await cancel(post, accountA)).status).toBe(409);
    expect(await whoAsked(post, accountA)).toEqual([['user', 'ui']]);
    expect(await whoAsked(post, accountB)).toEqual([]);
  });

  it.each([
    ['publishing', [CLAIM]],
    ['verifying', [CLAIM, VERIFY]],
  ])('is remembered for a channel not live yet while it is %s', async (state, steps) => {
    const post = await onBoth();
    await move(post, accountA, [CLAIM, WAIT]);
    await move(post, accountB, steps);
    const key = await insertGrant({ scopes: ['posts:read', 'posts:cancel'] });

    await ok(await cancel(post, accountB, key));
    expect(await asked(post, accountB)).toEqual([state, true]);
    expect(await asked(post, accountA)).toEqual(['retry_wait', false]);
    expect(await whoAsked(post, accountB)).toEqual([['grant', 'api']]);
    expect(await whoAsked(post, accountA)).toEqual([]);
  });
});
