import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  accountB,
  call,
  create,
  doc,
  errorOf,
  grantAuth,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterEach(async () => {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations set state = 'unconfirmed', state_reason = 'verify_inconclusive',
               version = version + 1, lease_until = null
         where state in ('publishing', 'verifying')`.execute(trx),
  );
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

type Accounts = readonly [string, ...string[]];

async function scheduled(accounts: Accounts): Promise<string> {
  const post = await create(ownerAuth, {
    items: [{ doc: doc('Retry') }],
    destinations: accounts.map((accountId) => ({ accountId, publishType: 'post' })),
  });
  const at = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
  expect((await scheduleCall(post, at, ownerAuth)).status).toBe(200);
  return post.id;
}

function onChannel(postId: string, account: string) {
  return sql`where post_id = ${internal(postId)} and social_account_id = ${decodePublicId('socialAccount', account)}`;
}

async function startSending(postId: string, account: string): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`update post_destinations set state = 'publishing', version = version + 1,
                lease_until = now() + interval '2 minutes', claimed_attempt_id = gen_random_uuid()
              ${onChannel(postId, account)}`.execute(trx);
  });
}

async function endAs(postId: string, account: string, end: string): Promise<void> {
  await startSending(postId, account);
  await owner.withActor(SYSTEM, async (trx) => {
    const { numAffectedRows } = await sql`update post_destinations set ${sql.raw(end)},
                version = version + 1, lease_until = null ${onChannel(postId, account)}`.execute(
      trx,
    );
    expect(numAffectedRows).toBe(1n);
  });
}

async function unschedule(postId: string, auth: Auth): Promise<Response> {
  const read = await call('GET', `posts/${postId}`, ownerAuth);
  const { version: expectedVersion } = (await read.json()) as { version: number };
  return await call('POST', `posts/${postId}/unschedule`, auth, { expectedVersion });
}

const RETRYING = `state = 'retry_wait', state_reason = 'absent_verified'`;
const ASKED = 'cancel_requested_at = now()';

it('keeps a key from taking a post back to draft once someone asked to cancel it', async () => {
  const postId = await scheduled([accountA]);
  await endAs(postId, accountA, `${RETRYING}, ${ASKED}`);
  const refused = await unschedule(postId, grantAuth);
  expect(refused.status).toBe(409);
  expect((await errorOf(refused)).code).toBe('conflict');
  expect((await unschedule(postId, ownerAuth)).status).toBe(200);
});

it('lets a key take back a retrying post that nobody asked to cancel', async () => {
  const postId = await scheduled([accountA]);
  await endAs(postId, accountA, RETRYING);
  expect((await unschedule(postId, grantAuth)).status).toBe(200);
});

it('ignores an old cancel request on a channel that does not move', async () => {
  const postId = await scheduled([accountA, accountB]);
  const unclear = `state = 'unconfirmed', state_reason = 'verify_inconclusive'`;
  await endAs(postId, accountB, `${unclear}, ${ASKED}`);
  expect((await unschedule(postId, grantAuth)).status).toBe(200);
});

async function cancel(postId: string, auth: Auth = ownerAuth): Promise<Response> {
  const read = await call('GET', `posts/${postId}`, ownerAuth);
  const { version: expectedVersion } = (await read.json()) as { version: number };
  return await call('POST', `posts/${postId}/cancel`, auth, { expectedVersion });
}

function cancels(postId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events as e')
      .innerJoin('post_destinations as d', 'd.id', 'e.resource_id')
      .select(['e.action', 'e.actor_kind', 'e.actor_id', 'e.surface', 'e.error_code'])
      .select(['d.state', 'e.post_version', 'd.frozen_post_version'])
      .where('e.post_id', '=', internal(postId))
      .where('e.action', 'like', 'destination.cancel%')
      .orderBy('e.action')
      .execute(),
  );
}

describe('the audit log', () => {
  const verifying = `state = 'verifying', state_reason = 'ambiguous_response'`;

  it.each([
    ['publishing', startSending],
    ['verifying', (postId: string, account: string) => endAs(postId, account, verifying)],
  ])('names who asked to cancel a post while it is %s, once', async (state, reach) => {
    const postId = await scheduled([accountA]);
    await reach(postId, accountA);
    expect((await cancel(postId)).status).toBe(200);
    expect((await cancel(postId)).status).toBe(409);
    const rows = await cancels(postId);
    expect(rows).toEqual([
      {
        action: 'destination.cancel_requested',
        actor_kind: 'user',
        actor_id: ownerId,
        surface: 'ui',
        error_code: null,
        state,
        post_version: rows[0]?.frozen_post_version,
        frozen_post_version: expect.any(Number),
      },
    ]);
  });

  it('names the key that asked, and its sponsor', async () => {
    const postId = await scheduled([accountA]);
    await startSending(postId, accountA);
    const key = await insertGrant({ scopes: ['posts:read', 'posts:cancel'] });
    expect((await cancel(postId, key)).status).toBe(200);
    const rows = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events as e')
        .innerJoin('access_grants as g', 'g.id', 'e.actor_id')
        .select(['e.actor_kind', 'e.surface', 'e.sponsor_user_id'])
        .where('e.post_id', '=', internal(postId))
        .where('e.action', '=', 'destination.cancel_requested')
        .execute(),
    );
    expect(rows).toEqual([{ actor_kind: 'grant', surface: 'api', sponsor_user_id: ownerId }]);
  });

  it('tells a channel that stops at once from one that was asked to stop', async () => {
    const postId = await scheduled([accountA, accountB]);
    await startSending(postId, accountA);
    expect((await cancel(postId)).status).toBe(200);
    expect(await cancels(postId)).toMatchObject([
      { action: 'destination.cancel_requested', state: 'publishing', actor_id: ownerId },
      { action: 'destination.canceled', state: 'canceled', actor_id: ownerId },
    ]);
  });
});
