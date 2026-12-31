import { encodePublicId } from '@kronaut/core';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { lockPost } from '../../access/post-access/lock.ts';
import { actAs, OwnerLost, ownerActing } from '../../flow/posts/owner/owner.ts';
import { newestRequest, openTurn, QUEUE, resumeTurn } from '../../flow/posts/owner/turn.ts';
import type { FeedRef } from './audit.ts';
import { type ItemPost, type PostingFeed, scheduleOrKeep } from './item.ts';
import type { ItemOutcome } from './seen.ts';
import { envOf, openFeed, ownerLost, type Settling } from './settle.ts';

const SYSTEM: Actor = { kind: 'system' };
const CLOSED: ReadonlySet<string> = new Set(['rejected', 'voided', 'withdrawn']);

interface Revisit {
  readonly settling: Settling;
  readonly feed: PostingFeed;
}

interface Revisited {
  readonly acted: number;
  readonly paused: boolean;
}

interface Waiting {
  readonly key: Buffer;
  readonly post_id: string;
  readonly publish_summary: string;
}

function waitingItems(trx: TenantDb, ref: FeedRef): Promise<Waiting[]> {
  return trx
    .selectFrom('rss_items as i')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'i.workspace_id').onRef('p.id', '=', 'i.post_id'),
    )
    .select(['i.key', 'p.id as post_id', 'p.publish_summary'])
    .where('i.workspace_id', '=', ref.workspaceId)
    .where('i.feed_id', '=', ref.feedId)
    .where('i.outcome', '=', 'requested')
    .where('p.deleted_at', 'is', null)
    .orderBy('i.created_at')
    .orderBy('i.key')
    .execute();
}

async function setOutcome(
  trx: TenantDb,
  ref: FeedRef,
  key: Buffer,
  post: Omit<ItemPost, 'postId'>,
) {
  await trx
    .updateTable('rss_items')
    .set({ outcome: post.outcome, error_code: post.errorCode })
    .where('workspace_id', '=', ref.workspaceId)
    .where('feed_id', '=', ref.feedId)
    .where('key', '=', key)
    .execute();
}

async function scheduleApproved(
  trx: TenantDb,
  { settling, feed }: Revisit,
  item: Waiting,
): Promise<ItemPost> {
  const env = envOf(settling);
  const acting = await ownerActing(
    trx,
    env.workspaceId,
    { ...feed, owner_grant_id: null },
    env.now,
  );
  const turn = await openTurn(trx, env, acting, item.post_id);
  return await scheduleOrKeep(trx, item.post_id, () => resumeTurn(trx, turn, QUEUE, 'feed'));
}

// Only an approval is acted on; a request someone closed leaves the post a draft to follow up by hand.
async function settled(
  trx: TenantDb,
  r: Revisit,
  item: Waiting,
): Promise<ItemOutcome | ItemPost | null> {
  const newest = await newestRequest(trx, r.settling.ref.workspaceId, item.post_id);
  if (newest !== undefined && CLOSED.has(newest.state)) return 'drafted';
  if (newest?.state !== 'approved') return null;
  if (item.publish_summary !== 'draft') return 'scheduled';
  return await scheduleApproved(trx, r, item);
}

async function revisitOne(
  trx: TenantDb,
  r: Revisit,
  item: Waiting,
): Promise<'acted' | 'idle' | 'owner_lost'> {
  const { ref, logger } = r.settling;
  await sql`savepoint rss_revisit`.execute(trx);
  try {
    const result = await settled(trx, r, item);
    if (result !== null) {
      const post = typeof result === 'string' ? { outcome: result, errorCode: null } : result;
      await setOutcome(trx, ref, item.key, post);
    }
    await sql`release savepoint rss_revisit`.execute(trx);
    await actAs(trx, SYSTEM);
    return result === null ? 'idle' : 'acted';
  } catch (err) {
    await sql`rollback to savepoint rss_revisit`.execute(trx);
    await actAs(trx, SYSTEM);
    if (err instanceof OwnerLost) return 'owner_lost';
    logger.error(
      { task: 'rss', feed: encodePublicId('rssFeed', ref.feedId) },
      'an RSS request could not be revisited',
    );
    return 'idle';
  }
}

// The items whose request somebody has answered, the oldest first.
async function answered(trx: TenantDb, s: Settling): Promise<string[]> {
  const feed = await openFeed(trx, s);
  if (feed?.mode !== 'queue') return [];
  const posts: string[] = [];
  for (const { post_id } of await waitingItems(trx, s.ref)) {
    const newest = await newestRequest(trx, s.ref.workspaceId, post_id);
    if (newest?.state === 'approved' || CLOSED.has(newest?.state ?? '')) posts.push(post_id);
  }
  return posts;
}

// Everything is read again under the lock of the post: a person can have changed the feed, or scheduled or deleted the
// post, since the last transaction.
async function revisitNext(trx: TenantDb, settling: Settling, postId: string) {
  const feed = await openFeed(trx, settling);
  if (feed?.mode !== 'queue') return 'stop';
  await lockPost(trx, settling.ref.workspaceId, postId);
  const item = (await waitingItems(trx, settling.ref)).find((one) => one.post_id === postId);
  if (item === undefined) return 'idle';
  const result = await revisitOne(trx, { settling, feed }, item);
  return result === 'owner_lost' ? await ownerLost(trx, settling) : result;
}

// One post in each transaction. A person can have given such a post videos, and a second post in the same transaction
// could take a lower id after a higher one, or wait for its row while the run holds the queue of the first.
export async function revisitRequests(
  db: Database,
  settling: Settling,
  budget: number,
): Promise<Revisited> {
  const { workspaceId } = settling.ref;
  let acted = 0;
  for (const post of await db.withTenant(workspaceId, SYSTEM, (trx) => answered(trx, settling))) {
    if (acted >= budget) break;
    const result = await db.withTenant(workspaceId, SYSTEM, (trx) =>
      revisitNext(trx, settling, post),
    );
    if (result === 'stop') break;
    if (result === 'paused') return { acted, paused: true };
    if (result === 'acted') acted++;
  }
  return { acted, paused: false };
}
