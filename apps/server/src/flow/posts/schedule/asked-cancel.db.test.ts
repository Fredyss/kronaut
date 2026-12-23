import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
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
  internal,
  owner,
  ownerAuth,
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

async function endAs(postId: string, account: string, end: string): Promise<void> {
  const where = sql`where post_id = ${internal(postId)} and social_account_id = ${decodePublicId('socialAccount', account)}`;
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`update post_destinations set state = 'publishing', version = version + 1,
                lease_until = now() + interval '2 minutes', claimed_attempt_id = gen_random_uuid()
              ${where}`.execute(trx);
    const { numAffectedRows } = await sql`update post_destinations set ${sql.raw(end)},
                version = version + 1, lease_until = null ${where}`.execute(trx);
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
