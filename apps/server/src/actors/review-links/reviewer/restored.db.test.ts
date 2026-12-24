import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterEach, beforeEach, expect, it } from 'vitest';
import {
  CLI,
  create,
  db,
  draft,
  owner,
  ownerAuth,
  ownerId,
  requested,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { addMember, openRequestOf, setPolicy } from '../../../steps/approvals/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { allowReviewers, asReviewer, makeLink, openLink, verified } from './testing.ts';

let test: TestDatabase;

beforeEach(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await db.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
});

afterEach(async () => {
  await stopPosts();
  await test?.stop();
});

async function markRestored(): Promise<void> {
  const operator = createDatabase({ connectionString: test.operatorUrl });
  try {
    await operator.withActor(CLI, (trx) => sql`select instance_mark_restored()`.execute(trx));
  } finally {
    await operator.destroy();
  }
}

it('REV-02 ends every link on a restore, its verified cookie and its open approvals too', async () => {
  await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
  await allowReviewers(true);
  const maker = await addMember('maker', true);
  const other = await addMember('other', true);
  const post = await requested(await create(ownerAuth, draft()));
  const { id } = await openRequestOf(post);
  const path = `approval-requests/${id}/decisions`;
  const body = { decision: 'approve' };
  const [voting, waiting] = [
    await makeLink(maker.auth, [post.id], { inviteeEmail: 'voted@outside.test' }),
    await makeLink(other.auth, [post.id], { inviteeEmail: 'waits@outside.test' }),
  ];
  const voted = await verified(voting, 'voted@outside.test');
  const cookie = await verified(waiting, 'waits@outside.test');
  expect((await asReviewer('POST', { cookie: voted, path, body })).status).toBe(200);
  const counted = () =>
    db.withTenant(workspaceId, { kind: 'system' }, async (trx) => {
      const { rows } = await sql<{ n: number }>`
        select approval_qualifying_votes(workspace_id, id)::int as n
          from approval_requests where state = 'open'`.execute(trx);
      return rows[0]?.n;
    });
  expect(await counted()).toBe(1);

  await markRestored();

  expect((await openLink(waiting.token)).status).toBe(401);
  expect((await asReviewer('GET', { cookie, path: 'posts' })).status).toBe(401);
  expect((await asReviewer('POST', { cookie, path, body })).status).toBe(401);
  expect(await counted()).toBe(0);
});

it('REV-02 deletes the reviewer sessions on a restore and records how many links it ended', async () => {
  const post = await create(ownerAuth, draft());
  const second = await makeLink(ownerAuth, [post.id], { inviteeEmail: 'second@outside.test' });
  const first = await makeLink(ownerAuth, [post.id], { inviteeEmail: 'first@outside.test' });
  await verified(first, 'first@outside.test');
  await verified(second, 'second@outside.test');
  const sessions = () =>
    owner.withActor(CLI, (trx) => trx.selectFrom('review_sessions').select('id').execute());
  expect(await sessions()).toHaveLength(2);

  await markRestored();

  expect(await sessions()).toEqual([]);
  const event = await owner.withActor(CLI, (trx) =>
    trx
      .selectFrom('security_events')
      .select('detail')
      .where('kind', '=', 'instance.restored')
      .executeTakeFirstOrThrow(),
  );
  expect(event.detail).toMatchObject({ review_links_ended: 2 });
});

it('REV-02 ends a link that is still being made while the restore is marked', async () => {
  const token = randomBytes(32);
  await whileHeld(
    owner,
    async (trx) => {
      await sql`select set_config('app.actor', ${`user:${ownerId}`}, true)`.execute(trx);
      await trx
        .insertInto('review_links')
        .values({
          workspace_id: workspaceId,
          token_hash: token,
          expires_at: sql<Date>`now() + interval '7 days'`,
          created_by: ownerId,
        })
        .execute();
    },
    async () => {
      await markRestored();
      return new Response();
    },
  );
  const link = await owner.withActor(CLI, (trx) =>
    trx
      .selectFrom('review_links')
      .select('revoked_at')
      .where('token_hash', '=', token)
      .executeTakeFirstOrThrow(),
  );
  expect(link.revoked_at).toBeInstanceOf(Date);
});
