import { sql } from 'kysely';
import { fakeManifest, type Seeded } from '../testing.ts';
import {
  CLI,
  fake,
  fixture,
  owner,
  publish,
  SYSTEM,
  seed,
  updateDestination,
  workspaceId,
} from './harness.ts';
import type { SeedItem } from './seed.ts';

export function allowParts({ threads }: { readonly threads: boolean } = { threads: true }): void {
  const post = fakeManifest.postTypes[0];
  if (post === undefined) throw new Error('the fake provider has no post type');
  fake.fallback({ kind: 'publish' });
  fake.configureChain({
    ...(threads ? { thread: { maxItems: 10, media: post.media } } : {}),
    comment: { text: post.text, steps: post.steps },
  });
}

export function reply(text: string, delayMinutes?: number): SeedItem {
  return { role: 'thread', text, ...(delayMinutes === undefined ? {} : { delayMinutes }) };
}

export function row(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'version', 'run_at', 'deadline_at', 'published_at'])
      .select(['remote_url', 'attempt_count', 'standing_approval_id'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

export async function partStates(seeded: Seeded): Promise<string[]> {
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('destination_items')
      .select('state')
      .where('destination_id', '=', seeded.destinationId)
      .orderBy('position')
      .execute(),
  );
  return rows.map((item) => item.state);
}

export async function minutesBetween(seeded: Seeded, from: Date | null): Promise<number> {
  const { run_at: runAt } = await row(seeded);
  if (runAt === null || from === null) throw new Error('the destination has no time to compare');
  return (runAt.getTime() - from.getTime()) / 60_000;
}

export async function makeDue(seeded: Seeded, minutesLate = 0): Promise<void> {
  await updateDestination(
    seeded,
    sql`deadline_at = deadline_at - (run_at - (now() - make_interval(mins => ${minutesLate}))),
        run_at = now() - make_interval(mins => ${minutesLate})`,
  );
}

export async function waiting(delayMinutes = 30, schedulerId?: string): Promise<Seeded> {
  const seeded = await seed({
    items: [reply('later', delayMinutes)],
    ...(schedulerId === undefined ? {} : { schedulerId }),
  });
  await publish(seeded);
  return seeded;
}

export interface Key {
  readonly keyId: string;
  readonly standingId: string;
}

interface KeyOptions {
  readonly standing: boolean;
  readonly sponsorId?: string;
  readonly granterId?: string;
}

export async function scheduleByKey(
  seeded: Seeded,
  { standing, sponsorId, granterId }: KeyOptions,
): Promise<Key> {
  return await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const key = await trx
      .insertInto('access_grants')
      .values({
        workspace_id: workspaceId,
        kind: 'api_key',
        name: 'Agent',
        sponsor_user_id: sponsorId ?? fixture.ownerUserId,
        scopes: ['posts:read', 'posts:draft', 'posts:schedule'],
        resource_scope: 'workspace',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    const approval = await trx
      .insertInto('standing_approvals')
      .values({
        workspace_id: workspaceId,
        grant_id: key.id,
        social_account_id: seeded.accountId,
        granted_by_user_id: granterId ?? fixture.ownerUserId,
        created_at: sql<Date>`now() - interval '1 hour'`,
        window_start: sql<Date>`now() - interval '1 hour'`,
        window_end: sql<Date>`now() + interval '1 day'`,
        daily_cap: 5,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .updateTable('posts')
      .set({ created_by_grant_id: key.id })
      .where('id', '=', seeded.postId)
      .execute();
    await trx
      .updateTable('post_destinations')
      .set({
        scheduled_by_user_id: null,
        scheduled_by_grant_id: key.id,
        standing_approval_id: standing ? approval.id : null,
      })
      .where('id', '=', seeded.destinationId)
      .execute();
    return { keyId: key.id, standingId: approval.id };
  });
}

export async function revoke(what: 'standing' | 'key', key: Key): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await (what === 'standing'
      ? sql`update standing_approvals set revoked_at = now(),
                   revoked_by_user_id = ${fixture.ownerUserId} where id = ${key.standingId}`
      : sql`update access_grants set revoked_at = now() where id = ${key.keyId}`
    ).execute(trx);
  });
}

export async function member(
  userId: string,
  role: 'editor' | 'viewer' | null,
  canApprove = false,
): Promise<void> {
  await owner.withActor(CLI, async (trx) => {
    await trx
      .deleteFrom('memberships')
      .where('workspace_id', '=', workspaceId)
      .where('user_id', '=', userId)
      .execute();
    if (role === null) return;
    await trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: userId, role, can_approve: canApprove })
      .execute();
  });
}

export async function approveByPerson(seeded: Seeded, approverId?: string): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`
      with request as (
        insert into approval_requests (workspace_id, post_id, post_version, content_hash,
          content_hash_v, policy_snapshot, required_approvals, state, resolved_at,
          requested_by_user_id)
        select workspace_id, post_id, 1, content_hash, 1, '{}', 1, 'approved', now(),
               ${fixture.ownerUserId}
          from post_destinations where id = ${seeded.destinationId}
        returning id, workspace_id, content_hash)
      insert into approval_request_destinations
        (workspace_id, request_id, destination_id, content_hash, schedule_bound)
      select workspace_id, id, ${seeded.destinationId}, content_hash, false from request
    `.execute(trx);
    await sql`
      update post_destinations d
         set approval_request_id = r.id, approval_schedule_bound = false
        from approval_requests r
       where d.id = ${seeded.destinationId} and r.post_id = d.post_id
    `.execute(trx);
    await sql`
      insert into approval_decisions
        (workspace_id, request_id, decision, approver_kind, user_id, session_reauth_at)
      select workspace_id, id, 'approve', 'user', ${approverId ?? fixture.ownerUserId}, now()
        from approval_requests where post_id = ${seeded.postId}
    `.execute(trx);
  });
}
