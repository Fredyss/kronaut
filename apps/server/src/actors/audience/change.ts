import type { Action } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { scopeUnit } from '../../access/post-access/units.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { empty } from '../../records/audience/empty.ts';

export interface CommentRef {
  readonly workspaceId: string;
  readonly commentId: string;
}

// Locks the comment. One that is emptied, the channel's own or under a deleted post isn't there for anyone.
async function lockComment(
  trx: TenantDb,
  ctx: RequestContext,
  { workspaceId, commentId }: CommentRef,
  action: Extract<Action, 'answers:draft' | 'audience:remove'>,
) {
  const row = await trx
    .selectFrom('audience_comments as c')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'c.workspace_id').onRef('a.id', '=', 'c.social_account_id'),
    )
    .innerJoin('post_destinations as d', (join) =>
      join.onRef('d.workspace_id', '=', 'c.workspace_id').onRef('d.id', '=', 'c.destination_id'),
    )
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .select(['c.version', 'd.post_id', 'c.done_at'])
    .select(['a.id as account_id', 'a.brand_id', 'a.location_id'])
    .where('c.workspace_id', '=', workspaceId)
    .where('c.id', '=', commentId)
    .where('c.own', '=', false)
    .where('c.emptied_at', 'is', null)
    .where('p.deleted_at', 'is', null)
    .forUpdate('c')
    .executeTakeFirst();
  if (row === undefined) throw new HttpError('not_found', 'This comment is no longer there.');
  const units = [scopeUnit(row.account_id, row.brand_id, row.location_id)];
  ctx.authorize('audience:read', { workspaceId, units: [units[0] ?? {}] });
  ctx.authorize(action, { workspaceId, units });
  return row;
}

export async function setDone(
  trx: TenantDb,
  ctx: RequestContext,
  ref: CommentRef,
  { done, version }: { readonly done: boolean; readonly version: number },
): Promise<{ version: number; done: boolean }> {
  const row = await lockComment(trx, ctx, ref, 'answers:draft');
  if (row.version !== version) {
    throw new HttpError('version_conflict', 'The writer changed this comment.');
  }
  const by = ctx.principal?.kind === 'user' ? ctx.principal.userId : null;
  if (done !== (row.done_at !== null)) {
    await trx
      .updateTable('audience_comments')
      .set({ done_at: done ? sql<Date>`now()` : null, done_by: done ? by : null })
      .where('workspace_id', '=', ref.workspaceId)
      .where('id', '=', ref.commentId)
      .execute();
  }
  return { version, done };
}

export async function removeComment(
  trx: TenantDb,
  ctx: RequestContext,
  ref: CommentRef,
): Promise<void> {
  const { workspaceId, commentId } = ref;
  const row = await lockComment(trx, ctx, ref, 'audience:remove');
  await empty(trx, workspaceId, { by: 'comment', ids: [commentId] }, 'removed');
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action: 'audience_comment.removed',
    resourceKind: 'audience_comment',
    resourceId: commentId,
    postId: row.post_id,
    accountIds: [row.account_id],
    args: {},
  });
}
