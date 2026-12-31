import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { WORKER_SOURCE } from '../../access/audit/write.ts';
import { lockPost } from '../../access/post-access/lock.ts';
import { bumpPost, lockDestinations } from '../../access/post-access/locks.ts';
import { lockToChange } from '../../base/workspaces/open.ts';
import { cancelLocked, requestStop } from '../../steps/publish/cancel.ts';
import { heldByRestore } from '../../steps/publish/maybe-live.ts';

const SYSTEM: Actor = { kind: 'system' };
const BATCH = 50;
const WAITING: ReadonlySet<string> = new Set(['scheduled', 'retry_wait']);

// What a restore holds may be live already, so it waits for a person, as when an API key cancels a post.
async function postsToStop(trx: TenantDb, workspaceId: string): Promise<string[]> {
  const rows = await trx
    .selectFrom('post_destinations')
    .select('post_id')
    .distinct()
    .where('workspace_id', '=', workspaceId)
    .where(sql<boolean>`not restore_in_doubt(restore_held, state, run_at)`)
    .where((eb) =>
      eb.or([
        eb('state', 'in', ['scheduled', 'retry_wait']),
        eb.and([eb('state', '=', 'publishing'), eb('cancel_requested_at', 'is', null)]),
      ]),
    )
    .orderBy('post_id')
    .limit(BATCH)
    .execute();
  return rows.map((row) => row.post_id);
}

async function stopPost(trx: TenantDb, workspaceId: string, postId: string): Promise<void> {
  if ((await lockPost(trx, workspaceId, postId)) === undefined) return;
  const locked = await lockDestinations(trx, workspaceId, postId);
  if (locked.length === 0) return;
  const held = await heldByRestore(trx, workspaceId, locked);
  const rows = locked.filter((row) => !held.has(row.id));
  const waiting = rows.filter((row) => WAITING.has(row.state));
  const sending = rows.filter(
    (row) => row.state === 'publishing' && row.cancel_requested_at === null,
  );
  if (waiting.length === 0 && sending.length === 0) return;
  await bumpPost(trx, workspaceId, postId);
  await requestStop(trx, WORKER_SOURCE, { workspaceId, postId }, sending);
  if (waiting.length === 0) return;
  await cancelLocked(
    trx,
    WORKER_SOURCE,
    { workspaceId, postId },
    waiting.map((row) => ({ row, reason: 'workspace_deleted' })),
  );
}

// The caller holds the workspace row. Returns whether there may be more.
export async function stopBatch(trx: TenantDb, workspaceId: string): Promise<boolean> {
  const posts = await postsToStop(trx, workspaceId);
  for (const postId of posts) await stopPost(trx, workspaceId, postId);
  return posts.length > 0;
}

export async function stopPosts(
  { db }: { readonly db: Database },
  workspaceId: string,
): Promise<void> {
  for (;;) {
    const more = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const workspace = await lockToChange(trx, workspaceId);
      if (workspace === undefined || workspace.deletionRequestedAt === null) return false;
      return await stopBatch(trx, workspaceId);
    });
    if (!more) return;
  }
}

// What publishes on its own: a resumed feed posts what it missed.
export async function pauseFeeds(trx: TenantDb, workspaceId: string): Promise<string[]> {
  const paused = await trx
    .updateTable('rss_feeds')
    .set({ state: 'paused', paused_reason: 'manual', updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('state', '=', 'active')
    .returning('id')
    .execute();
  return paused.map((feed) => feed.id);
}
