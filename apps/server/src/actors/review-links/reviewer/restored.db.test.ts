import { randomUUID } from 'node:crypto';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  CLI,
  create,
  db,
  draft,
  ownerAuth,
  requested,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { addMember, openRequestOf, setPolicy } from '../../../steps/approvals/testing.ts';
import { allowReviewers, asReviewer, makeLink, openLink, verified } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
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
  await db.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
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
