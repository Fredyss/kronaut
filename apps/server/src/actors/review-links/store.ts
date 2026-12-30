import { type AccessScope, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { visibleIn } from '../../access/post-access/reads.ts';
import { isErasedAddress } from '../../infrastructure/review-link/erased.ts';
import { linkStatus } from '../../infrastructure/review-link/usable.ts';

export const LINK_MAX_DAYS = 90;
export const LINK_POSTS_MAX = 100;
export const LIST_MAX = 200;

export const ReviewLinkSchema = z.object({
  id: z.string(),
  postIds: z.array(z.string()),
  inviteeEmail: z.string(),
  inviteeName: z.string().nullable(),
  erased: z.boolean(),
  canComment: z.boolean(),
  canDecide: z.boolean(),
  language: z.enum(['en', 'sk', 'cs']).nullable(),
  status: z.enum(['active', 'expired', 'revoked']),
  expiresAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  createdBy: z.string(),
  revokedAt: z.iso.datetime().nullable(),
  revokedBy: z.string().nullable(),
  lastUsedAt: z.iso.datetime().nullable(),
});

export const ReviewLinkPageSchema = z.object({
  items: z.array(ReviewLinkSchema),
  nextCursor: z.string().nullable(),
});

type ReviewLinkPage = z.output<typeof ReviewLinkPageSchema>;

export interface PageRequest {
  readonly after: string | null;
  readonly limit: number;
}

export type ReviewLinkDto = z.output<typeof ReviewLinkSchema>;

export interface LinkFilter {
  readonly workspaceId: string;
  readonly id?: string;
  readonly postId?: string;
  readonly scope?: AccessScope | null;
  readonly creatorId?: string;
}

// A creator who lost reach still lists their own link, but not the ids of posts they can no longer see.
function reachable(scope: AccessScope | null | undefined) {
  return scope === undefined || scope === null ? sql<boolean>`true` : visibleIn(scope);
}

function listQuery(trx: TenantDb, filter: LinkFilter) {
  let query = trx
    .selectFrom('review_links as l')
    .select([
      'l.id',
      'l.invitee_email',
      'l.invitee_name',
      'l.can_comment',
      'l.can_decide',
      'l.language',
      'l.expires_at',
      'l.created_at',
      'l.created_by',
      'l.revoked_at',
      'l.revoked_by',
      'l.last_used_at',
    ])
    .select(
      sql<string[]>`array(
        SELECT rp.post_id FROM review_link_posts rp
          JOIN posts p ON p.workspace_id = rp.workspace_id AND p.id = rp.post_id
         WHERE rp.workspace_id = l.workspace_id AND rp.review_link_id = l.id AND p.deleted_at IS NULL
           AND ${reachable(filter.scope)}
         ORDER BY rp.post_id)`.as('post_ids'),
    )
    .where('l.workspace_id', '=', filter.workspaceId);
  if (filter.id !== undefined) query = query.where('l.id', '=', filter.id);
  if (filter.postId !== undefined) {
    const { postId } = filter;
    query = query.where(({ exists, selectFrom }) =>
      exists(
        selectFrom('review_link_posts as rp')
          .select(sql`1`.as('one'))
          .whereRef('rp.workspace_id', '=', 'l.workspace_id')
          .whereRef('rp.review_link_id', '=', 'l.id')
          .where('rp.post_id', '=', postId),
      ),
    );
  }
  const { scope } = filter;
  // Judged over every post in the set, deleted ones included, the same reach revoke asks for; a creator always sees their own.
  if (scope !== undefined && scope !== null) {
    query = query.where(
      sql<boolean>`(l.created_by = ${filter.creatorId ?? null}::uuid OR NOT EXISTS (
        SELECT 1 FROM review_link_posts rp
          JOIN posts p ON p.workspace_id = rp.workspace_id AND p.id = rp.post_id
         WHERE rp.workspace_id = l.workspace_id AND rp.review_link_id = l.id
           AND NOT ${visibleIn(scope)}))`,
    );
  }
  return query.orderBy('l.created_at', 'desc').orderBy('l.id', 'desc');
}

type Row = Awaited<ReturnType<ReturnType<typeof listQuery>['execute']>>[number];

function iso(date: Date | null): string | null {
  return date === null ? null : date.toISOString();
}

function linkDto(row: Row, now: Temporal.Instant): ReviewLinkDto {
  return {
    id: encodePublicId('reviewLink', row.id),
    postIds: row.post_ids.map((id) => encodePublicId('post', id)),
    inviteeEmail: row.invitee_email ?? '',
    inviteeName: row.invitee_name,
    erased: isErasedAddress(row.invitee_email ?? ''),
    canComment: row.can_comment,
    canDecide: row.can_decide,
    language: ReviewLinkSchema.shape.language.parse(row.language),
    status: linkStatus(row, now),
    expiresAt: row.expires_at.toISOString(),
    createdAt: row.created_at.toISOString(),
    createdBy: encodePublicId('user', row.created_by),
    revokedAt: iso(row.revoked_at),
    revokedBy: row.revoked_by === null ? null : encodePublicId('user', row.revoked_by),
    lastUsedAt: iso(row.last_used_at),
  };
}

export async function listLinks(
  trx: TenantDb,
  filter: LinkFilter,
  page: PageRequest,
  now: Temporal.Instant,
): Promise<ReviewLinkPage> {
  let query = listQuery(trx, filter);
  if (page.after !== null) {
    query = query.where(
      sql<boolean>`(l.created_at, l.id) < (SELECT c.created_at, c.id FROM review_links c
        WHERE c.workspace_id = ${filter.workspaceId} AND c.id = ${page.after})`,
    );
  }
  const rows = await query.limit(page.limit + 1).execute();
  const items = rows.slice(0, page.limit).map((row) => linkDto(row, now));
  return { items, nextCursor: rows.length > page.limit ? (items.at(-1)?.id ?? null) : null };
}

export async function linkVisible(trx: TenantDb, filter: LinkFilter): Promise<boolean> {
  const found = await listQuery(trx, filter).executeTakeFirst();
  return found !== undefined;
}

export async function readLink(
  trx: TenantDb,
  workspaceId: string,
  id: string,
  now: Temporal.Instant,
): Promise<ReviewLinkDto | undefined> {
  const row = await listQuery(trx, { workspaceId, id }).executeTakeFirst();
  return row === undefined ? undefined : linkDto(row, now);
}
