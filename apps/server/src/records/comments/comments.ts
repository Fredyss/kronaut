import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { cursorAfter } from '../../base/http/cursor-page.ts';
import { invalid } from '../../base/http/issues.ts';

const COMMENT_BODY_MAX = 5000;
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

export const CommentPageSchema = z.object({
  items: z.array(CommentSchema),
  nextCursor: z.string().nullable(),
});

export type CommentPage = z.output<typeof CommentPageSchema>;

export interface PageRequest {
  readonly after: string | null;
  readonly limit: number;
}

export const NewCommentSchema = z.strictObject({
  body: z.string().trim().normalize('NFC').min(1).max(COMMENT_BODY_MAX),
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
    .select((eb) =>
      eb
        .selectFrom('comments as parent')
        .select('parent.review_link_id')
        .whereRef('parent.workspace_id', '=', 'comments.workspace_id')
        .whereRef('parent.id', '=', 'comments.parent_id')
        .as('parent_link_id'),
    )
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

// A member's reply to another link's reviewer is visible to this reviewer, but the comment it answers is not.
function parentFor(row: Row, view: CommentView): string | null {
  if (row.parent_id === null) return null;
  const hidden =
    view.reviewLinkId !== undefined &&
    row.parent_link_id !== null &&
    row.parent_link_id !== view.reviewLinkId;
  return hidden ? null : encodePublicId('comment', row.parent_id);
}

function commentDto(row: Row, view: CommentView): CommentDto {
  const forMembers = view.reviewLinkId === undefined;
  const userId = forMembers ? row.author_user_id : null;
  const linkId = row.review_link_id;
  return {
    id: encodePublicId('comment', row.id),
    postId: encodePublicId('post', row.post_id),
    parentId: parentFor(row, view),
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

export function commentPage(query: {
  readonly cursor?: string | undefined;
  readonly limit?: number | undefined;
}): PageRequest {
  return { after: cursorAfter('comment', query.cursor), limit: query.limit ?? COMMENTS_MAX };
}

// Looked up by what the viewer may see, not by deleted_at, so a comment deleted after its cursor was issued still pages.
async function requireCursor(trx: TenantDb, view: CommentView, id: string): Promise<void> {
  let query = trx
    .selectFrom('comments')
    .select('id')
    .where('workspace_id', '=', view.workspaceId)
    .where('post_id', '=', view.postId)
    .where('id', '=', id);
  const linkId = view.reviewLinkId;
  if (linkId !== undefined) {
    query = query.where((eb) =>
      eb.or([eb('review_link_id', 'is', null), eb('review_link_id', '=', linkId)]),
    );
  }
  if ((await query.executeTakeFirst()) === undefined) {
    throw invalid([{ path: 'query.cursor', code: 'invalid_cursor' }]);
  }
}

export async function listComments(
  trx: TenantDb,
  view: CommentView,
  page: PageRequest,
): Promise<CommentPage> {
  let query = visibleComments(trx, view);
  if (page.after !== null) {
    await requireCursor(trx, view, page.after);
    query = query.where(
      sql<boolean>`(created_at, id) > (SELECT c.created_at, c.id FROM comments c
        WHERE c.workspace_id = ${view.workspaceId} AND c.id = ${page.after})`,
    );
  }
  const rows = await query
    .orderBy('created_at')
    .orderBy('id')
    .limit(page.limit + 1)
    .execute();
  const items = rows.slice(0, page.limit).map((row) => commentDto(row, view));
  const last = rows.length > page.limit ? rows[page.limit - 1] : undefined;
  return { items, nextCursor: last === undefined ? null : encodePublicId('comment', last.id) };
}

export async function readComment(
  trx: TenantDb,
  view: CommentView,
  id: string,
): Promise<CommentDto> {
  const row = await visibleComments(trx, view).where('id', '=', id).executeTakeFirstOrThrow();
  return commentDto(row, view);
}
