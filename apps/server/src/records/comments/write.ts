import { randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { auditActor } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { type CommentDto, type CommentView, readComment, visibleComments } from './comments.ts';

export type CommentAuthor =
  | { readonly kind: 'user'; readonly userId: string }
  | { readonly kind: 'grant'; readonly grantId: string }
  | {
      readonly kind: 'reviewer';
      readonly linkId: string;
      readonly name: string | null;
      readonly verifiedAt: Date | null;
    };

export interface NewComment {
  readonly view: CommentView;
  readonly author: CommentAuthor;
  readonly body: string;
  readonly parentId?: string;
}

export function memberAuthor(ctx: RequestContext): CommentAuthor {
  const { principal } = ctx;
  if (principal?.kind === 'user') return { kind: 'user', userId: principal.userId };
  if (principal?.kind === 'grant') return { kind: 'grant', grantId: principal.grantId };
  throw new HttpError('internal', 'No member or key is bound to this request.');
}

async function authorColumns(trx: TenantDb, workspaceId: string, author: CommentAuthor) {
  if (author.kind === 'reviewer') {
    return {
      review_link_id: author.linkId,
      author_name: author.name,
      reviewer_verified_at: author.verifiedAt,
    };
  }
  if (author.kind === 'grant') {
    const grant = await trx
      .selectFrom('access_grants')
      .select('name')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', author.grantId)
      .executeTakeFirstOrThrow();
    return { author_grant_id: author.grantId, author_name: grant.name };
  }
  const user = await trx
    .selectFrom('users')
    .select('display_name')
    .where('id', '=', author.userId)
    .executeTakeFirst();
  return { author_user_id: author.userId, author_name: user?.display_name ?? null };
}

// A reply stays on its post, and a reviewer answers only what it can see.
async function parentOf(trx: TenantDb, view: CommentView, value: string | undefined) {
  if (value === undefined) return null;
  const id = decodePublicId('comment', value);
  const found =
    id === null
      ? undefined
      : await visibleComments(trx, view).where('id', '=', id).executeTakeFirst();
  if (found === undefined) throw unprocessable([{ path: 'body.parentId', code: 'not_found' }]);
  return found.id;
}

export async function writeComment(
  trx: TenantDb,
  ctx: RequestContext,
  input: NewComment,
): Promise<CommentDto> {
  const { workspaceId, postId } = input.view;
  const parentId = await parentOf(trx, input.view, input.parentId);
  const post = await trx
    .selectFrom('posts')
    .select('version')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', postId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
  if (post === undefined) throw new HttpError('not_found', 'Post not found.');
  const inserted = await trx
    .insertInto('comments')
    .values({
      workspace_id: workspaceId,
      post_id: postId,
      parent_id: parentId,
      anchor: 'post',
      post_version: post.version,
      body: input.body.normalize('NFC'),
      ...(await authorColumns(trx, workspaceId, input.author)),
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...(await auditActor(trx, workspaceId, ctx)),
      action: 'comment.created',
      resource_kind: 'comment',
      resource_id: inserted.id,
      post_id: postId,
      post_version: post.version,
      outcome: 'ok',
      args_summary: JSON.stringify({ reply: parentId !== null }),
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
  return await readComment(trx, input.view, inserted.id);
}
