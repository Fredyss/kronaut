import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';

export const COMMENT_BODY_MAX = 5000;
export const COMMENTS_MAX = 500;

export const CommentSchema = z.object({
  id: z.string(),
  postId: z.string(),
  parentId: z.string().nullable(),
  body: z.string(),
  postVersion: z.number().int(),
  author: z.object({
    kind: z.enum(['member', 'key', 'reviewer']),
    name: z.string().nullable(),
    userId: z.string().nullable(),
    reviewLinkId: z.string().nullable(),
  }),
  verified: z.boolean().nullable(),
  createdAt: z.iso.datetime(),
});

export type CommentDto = z.output<typeof CommentSchema>;

export const NewCommentSchema = z.strictObject({
  body: z.string().trim().min(1).max(COMMENT_BODY_MAX),
  parentId: z.string().optional(),
});

export interface CommentView {
  readonly workspaceId: string;
  readonly postId: string;
  readonly reviewLinkId?: string;
}

// A reviewer sees members' and keys' comments and its own link's, never another link's, and no member ids.
export function visibleComments(trx: TenantDb, view: CommentView) {
  let query = trx
    .selectFrom('comments')
    .select(['id', 'post_id', 'parent_id', 'body', 'post_version', 'created_at'])
    .select(['author_user_id', 'author_grant_id', 'review_link_id', 'author_name'])
    .select('reviewer_verified_at')
    .where('workspace_id', '=', view.workspaceId)
    .where('post_id', '=', view.postId)
    .where('deleted_at', 'is', null);
  const linkId = view.reviewLinkId;
  if (linkId !== undefined) {
    query = query.where((eb) =>
      eb.or([eb('review_link_id', 'is', null), eb('review_link_id', '=', linkId)]),
    );
  }
  return query;
}

type Row = Awaited<ReturnType<ReturnType<typeof visibleComments>['execute']>>[number];

function authorKind(row: Row): CommentDto['author']['kind'] {
  if (row.review_link_id !== null) return 'reviewer';
  return row.author_grant_id === null ? 'member' : 'key';
}

function commentDto(row: Row, view: CommentView): CommentDto {
  const forMembers = view.reviewLinkId === undefined;
  const userId = forMembers ? row.author_user_id : null;
  const linkId = row.review_link_id;
  return {
    id: encodePublicId('comment', row.id),
    postId: encodePublicId('post', row.post_id),
    parentId: row.parent_id === null ? null : encodePublicId('comment', row.parent_id),
    body: row.body,
    postVersion: row.post_version,
    author: {
      kind: authorKind(row),
      name: row.author_name,
      userId: userId === null ? null : encodePublicId('user', userId),
      reviewLinkId: linkId === null ? null : encodePublicId('reviewLink', linkId),
    },
    verified: linkId === null ? null : row.reviewer_verified_at !== null,
    createdAt: row.created_at.toISOString(),
  };
}

export async function listComments(trx: TenantDb, view: CommentView): Promise<CommentDto[]> {
  const rows = await visibleComments(trx, view)
    .orderBy('created_at')
    .orderBy('id')
    .limit(COMMENTS_MAX)
    .execute();
  return rows.map((row) => commentDto(row, view));
}

export async function readComment(
  trx: TenantDb,
  view: CommentView,
  id: string,
): Promise<CommentDto> {
  const row = await visibleComments(trx, view).where('id', '=', id).executeTakeFirstOrThrow();
  return commentDto(row, view);
}
