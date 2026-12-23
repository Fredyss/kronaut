import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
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

async function retrying(canceled: boolean) {
  const post = await create(ownerAuth, {
    items: [{ doc: doc('Retry') }],
    destinations: [{ accountId: accountA, publishType: 'post' }],
  });
  const at = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
  expect((await scheduleCall(post, at, ownerAuth)).status).toBe(200);
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`update post_destinations set state = 'publishing', version = version + 1,
                lease_until = now() + interval '2 minutes', claimed_attempt_id = gen_random_uuid()
              where post_id = ${internal(post.id)}`.execute(trx);
    await sql`update post_destinations set state = 'retry_wait', state_reason = 'absent_verified',
                version = version + 1, lease_until = null,
                cancel_requested_at = case when ${canceled} then now() end
              where post_id = ${internal(post.id)}`.execute(trx);
  });
  const read = await call('GET', `posts/${post.id}`, ownerAuth);
  const { version: expectedVersion } = (await read.json()) as { version: number };
  return (auth: Auth) => call('POST', `posts/${post.id}/unschedule`, auth, { expectedVersion });
}

it('keeps a key from taking a post back to draft once someone asked to cancel it', async () => {
  const unschedule = await retrying(true);
  const refused = await unschedule(grantAuth);
  expect(refused.status).toBe(409);
  expect((await errorOf(refused)).code).toBe('conflict');
  expect((await unschedule(ownerAuth)).status).toBe(200);
});

it('lets a key take back a retrying post that nobody asked to cancel', async () => {
  const unschedule = await retrying(false);
  expect((await unschedule(grantAuth)).status).toBe(200);
});
