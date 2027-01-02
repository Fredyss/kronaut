import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import { auditActor } from '../../access/audit/write.ts';
import { destinationRows } from '../../access/post-access/locks.ts';
import { postUnits } from '../../access/post-access/units.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { NarrowedResource } from '../../base/http/read-scope.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { type ProviderRegistry, postTypeOf } from '../../base/providers/providers.ts';
import { ownerColumns } from '../../flow/posts/owner/owner.ts';
import {
  damagedOfPost,
  holdPostOriginals,
  loadContent,
  unusableMedia,
} from '../../flow/posts/schedule/content.ts';
import { preflightFailed } from '../../flow/posts/schedule/preflight.ts';

export const RECENT = 10;

export interface EvergreenTarget {
  readonly workspaceId: string;
  readonly postId: string;
}

export async function readResource(
  trx: TenantDb,
  { workspaceId, postId }: EvergreenTarget,
): Promise<NarrowedResource> {
  const post = await trx
    .selectFrom('posts')
    .select(['id', 'brand_id', 'location_id'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', postId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
  if (post === undefined) throw new HttpError('not_found', 'Post not found.');
  return { workspaceId, postId, units: await postUnits(trx, workspaceId, post) };
}

export async function recentCopies(trx: TenantDb, { workspaceId, postId }: EvergreenTarget) {
  const rows = await trx
    .selectFrom('evergreen_runs as r')
    .leftJoin('posts as c', (join) =>
      join
        .onRef('c.workspace_id', '=', 'r.workspace_id')
        .onRef('c.id', '=', 'r.copy_post_id')
        .on('c.deleted_at', 'is', null),
    )
    .select(['r.social_account_id', 'r.slot_at', 'c.id as copy_id'])
    .where('r.workspace_id', '=', workspaceId)
    .where('r.evergreen_post_id', '=', postId)
    .orderBy('r.slot_at', 'desc')
    .orderBy('r.id', 'desc')
    .limit(RECENT)
    .execute();
  return rows.map((row) => ({
    channelId: encodePublicId('socialAccount', row.social_account_id),
    slotAt: row.slot_at.toISOString(),
    copyPostId: row.copy_id === null ? null : encodePublicId('post', row.copy_id),
  }));
}

export async function readEvergreen(trx: TenantDb, target: EvergreenTarget) {
  const row = await trx
    .selectFrom('evergreen_posts')
    .select(['state', 'state_reason'])
    .where('workspace_id', '=', target.workspaceId)
    .where('post_id', '=', target.postId)
    .executeTakeFirst();
  if (row === undefined) throw new HttpError('not_found', 'The post is not evergreen.');
  return row;
}

async function audit(trx: TenantDb, ctx: RequestContext, target: EvergreenTarget, action: string) {
  const { workspaceId, postId } = target;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...(await auditActor(trx, workspaceId, ctx)),
      action,
      resource_kind: 'evergreen_post',
      resource_id: postId,
      post_id: postId,
      outcome: 'ok',
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
}

export interface EvergreenDeps {
  readonly providers: ProviderRegistry;
  readonly store: MediaStore;
}

async function refuseUnusable(
  trx: TenantDb,
  { providers, store }: EvergreenDeps,
  target: EvergreenTarget,
): Promise<void> {
  const damaged = await damagedOfPost(trx, store, target);
  await holdPostOriginals(trx, target);
  const rows = await destinationRows(trx, target.workspaceId, target.postId).execute();
  const using = rows.map((row, index) => ({
    index,
    variantId: row.variant_id,
    postType: postTypeOf(providers.get(row.provider), row.publish_type),
  }));
  const details = unusableMedia(await loadContent(trx, target), using, damaged);
  if (details.length > 0) throw preflightFailed(details);
}

export async function markEvergreen(
  deps: EvergreenDeps,
  trx: TenantDb,
  ctx: RequestContext,
  target: EvergreenTarget,
) {
  const { workspaceId, postId } = target;
  await refuseUnusable(trx, deps, target);
  const owner = { owner_user_id: null, owner_grant_id: null, ...ownerColumns(ctx.principal) };
  const changed = await trx
    .insertInto('evergreen_posts')
    .values({ workspace_id: workspaceId, post_id: postId, ...owner })
    .onConflict((oc) =>
      oc
        .columns(['workspace_id', 'post_id'])
        .doUpdateSet({ state: 'active', state_reason: null, ...owner, updated_at: sql`now()` })
        .where('evergreen_posts.state', '=', 'removed'),
    )
    .returning('post_id')
    .executeTakeFirst();
  if (changed !== undefined) await audit(trx, ctx, target, 'evergreen.marked');
}

export async function unmarkEvergreen(trx: TenantDb, ctx: RequestContext, target: EvergreenTarget) {
  const { workspaceId, postId } = target;
  const changed = await trx
    .updateTable('evergreen_posts')
    .set({ state: 'removed', state_reason: 'unmarked', updated_at: sql`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .where('state', '=', 'active')
    .returning('post_id')
    .executeTakeFirst();
  if (changed !== undefined) await audit(trx, ctx, target, 'evergreen.unmarked');
}
