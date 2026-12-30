import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { type SweepDeps, sweepCron } from '../../../infrastructure/jobs/workspace-sweep.ts';

const DELETED_POST_RETENTION_DAYS = 30;
const WALK = { task: CRON_TASKS.postRetention, closed: 'visit' } as const;
const PAGE = 500;
const SYSTEM: Actor = { kind: 'system' };
// sweep_workspaces goes on during a pause, but a restore is still being checked then, so nothing is erased for good.
const EXPIRED = sql<boolean>`deleted_at < now() - make_interval(days => ${DELETED_POST_RETENTION_DAYS}) and not instance_paused()`;

interface Counts extends Record<string, number> {
  workspaces: number;
  posts: number;
  failed: number;
}

function expiredPage(db: Database, workspaceId: string, after: string | null, page: number) {
  return db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const rows = await trx
      .selectFrom('posts')
      .select('id')
      .where('workspace_id', '=', workspaceId)
      .where(EXPIRED)
      .$if(after !== null, (query) => query.where('id', '>', after as string))
      .orderBy('id')
      .limit(page)
      .execute();
    return rows.map((row) => row.id);
  });
}

// A deleted post takes its comments and votes with it in an order that Postgres picks. Erasing a reviewer changes the same
// rows, so whoever does either takes this lock before any post, review link, comment or vote.
export async function lockErasing(trx: TenantDb, workspaceId: string): Promise<void> {
  await sql`select pg_advisory_xact_lock(hashtextextended(${`erasing:${workspaceId}`}, 0))`.execute(
    trx,
  );
}

async function erasePost(db: Database, workspaceId: string, postId: string): Promise<number> {
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    await lockErasing(trx, workspaceId);
    const result = await trx
      .deleteFrom('posts')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', postId)
      .where(EXPIRED)
      .executeTakeFirst();
    return Number(result.numDeletedRows);
  });
}

async function eraseIn(deps: SweepDeps, counts: Counts, workspaceId: string, page: number) {
  let after: string | null = null;
  for (;;) {
    const ids: string[] = await expiredPage(deps.db, workspaceId, after, page);
    for (const postId of ids) {
      try {
        counts.posts += await erasePost(deps.db, workspaceId, postId);
      } catch (err) {
        counts.failed++;
        deps.logger.error({ err, workspaceId, postId }, 'a deleted post could not be erased');
      }
    }
    after = ids.at(-1) ?? null;
    if (ids.length < page) return;
  }
}

export async function eraseDeletedPosts(deps: SweepDeps, page: number = PAGE): Promise<string> {
  const counts: Counts = { workspaces: 0, posts: 0, failed: 0 };
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    await eraseIn(deps, counts, workspaceId, page);
  });
}
