import {
  type AccessScope,
  type GrantPrincipal,
  type ReviewerPrincipal,
  ROLES,
  type Role,
  type UserPrincipal,
} from '@kronaut/core';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import type { GrantTokenRecord } from '../../../identity/auth/grant.ts';
import type { ReviewSessionRecord } from '../../../identity/auth/review-session.ts';
import { isOpen } from '../../workspaces/open.ts';
import type { SessionInfo } from '../request.ts';
import { joinWrites } from './write-lock.ts';

export interface Bound<P> {
  readonly principal: P;
  readonly accessScope: AccessScope | undefined;
}

function toRole(value: string): Role {
  const role = ROLES.find((r) => r === value);
  if (role === undefined) throw new Error('membership has an unknown role');
  return role;
}

async function loadAccessScope(
  trx: TenantDb,
  workspaceId: string,
  column: 'user_id' | 'grant_id',
  id: string,
): Promise<AccessScope> {
  const rows = await trx
    .selectFrom('access_scopes')
    .select(['brand_id', 'location_id', 'social_account_id'])
    .where('workspace_id', '=', workspaceId)
    .where(column, '=', id)
    .execute();
  return {
    brandIds: rows.flatMap((r) => (r.brand_id === null ? [] : [r.brand_id])),
    locationIds: rows.flatMap((r) => (r.location_id === null ? [] : [r.location_id])),
    socialAccountIds: rows.flatMap((r) =>
      r.social_account_id === null ? [] : [r.social_account_id],
    ),
  };
}

export async function bindUserIn(
  trx: TenantDb,
  workspaceId: string,
  userId: string,
  authenticatedAt: Temporal.Instant,
): Promise<Bound<UserPrincipal> | null> {
  if (!(await isOpen(trx, workspaceId))) return null;
  const membership = await trx
    .selectFrom('memberships')
    .select(['role', 'can_approve', 'resource_scope'])
    .where('workspace_id', '=', workspaceId)
    .where('user_id', '=', userId)
    .executeTakeFirst();
  if (membership === undefined) return null;
  const restricted = membership.resource_scope === 'restricted';
  const principal: UserPrincipal = {
    kind: 'user',
    userId,
    workspaceId,
    role: toRole(membership.role),
    canApprove: membership.can_approve,
    restricted,
    authenticatedAt,
  };
  const accessScope = restricted
    ? await loadAccessScope(trx, workspaceId, 'user_id', userId)
    : undefined;
  return { principal, accessScope };
}

// The locks make a sign-out or a restore wait for this write, or this write see that the session has ended.
export async function sessionOpen(
  trx: TenantDb,
  { sessionId, userId }: Pick<SessionInfo, 'sessionId' | 'userId'>,
): Promise<boolean> {
  await joinWrites(trx, userId);
  const row = await trx
    .selectFrom('sessions')
    .select('id')
    .where('id', '=', sessionId)
    .forKeyShare()
    .executeTakeFirst();
  return row !== undefined;
}

// The row lock keeps a role change or removal waiting until the caller's write commits.
export async function holdMembership(
  trx: TenantDb,
  workspaceId: string,
  userId: string,
): Promise<void> {
  await trx
    .selectFrom('memberships')
    .select('user_id')
    .where('workspace_id', '=', workspaceId)
    .where('user_id', '=', userId)
    .forShare()
    .execute();
}

export async function bindUserForWrite(
  trx: TenantDb,
  workspaceId: string,
  session: Pick<SessionInfo, 'userId' | 'reauthenticatedAt'>,
): Promise<Bound<UserPrincipal> | null> {
  const { userId, reauthenticatedAt } = session;
  await holdMembership(trx, workspaceId, userId);
  return await bindUserIn(trx, workspaceId, userId, reauthenticatedAt);
}

export async function bindUser(
  db: Database,
  workspaceId: string,
  session: SessionInfo,
): Promise<Bound<UserPrincipal> | null> {
  return await db.withTenant(workspaceId, { kind: 'user', id: session.userId }, (trx) =>
    bindUserIn(trx, workspaceId, session.userId, session.reauthenticatedAt),
  );
}

export async function bindGrantIn(
  trx: TenantDb,
  grant: GrantTokenRecord,
): Promise<Bound<GrantPrincipal> | null> {
  if (!(await isOpen(trx, grant.workspaceId))) return null;
  const row = await trx
    .selectFrom('access_grants')
    .select('resource_scope')
    .where('workspace_id', '=', grant.workspaceId)
    .where('id', '=', grant.grantId)
    .executeTakeFirst();
  if (row === undefined) return null;
  const sponsor = await trx
    .selectFrom('memberships')
    .select('role')
    .where('workspace_id', '=', grant.workspaceId)
    .where('user_id', '=', grant.sponsorUserId)
    .executeTakeFirst();
  const restricted = row.resource_scope === 'restricted';
  const principal: GrantPrincipal = {
    kind: 'grant',
    grantId: grant.grantId,
    workspaceId: grant.workspaceId,
    sponsorUserId: grant.sponsorUserId,
    sponsorRole: sponsor === undefined ? null : toRole(sponsor.role),
    scopes: grant.scopes,
    restricted,
  };
  const accessScope = restricted
    ? await loadAccessScope(trx, grant.workspaceId, 'grant_id', grant.grantId)
    : undefined;
  return { principal, accessScope };
}

export async function bindGrant(
  db: Database,
  grant: GrantTokenRecord,
): Promise<Bound<GrantPrincipal> | null> {
  return await db.withTenant(grant.workspaceId, { kind: 'grant', id: grant.grantId }, (trx) =>
    bindGrantIn(trx, grant),
  );
}

// A deleted post leaves the set (ADR-0090); a code counts for 12 hours by the database's clock, and not on a locked link.
export async function bindReviewer(
  db: Database,
  record: ReviewSessionRecord,
): Promise<ReviewerPrincipal | null> {
  const { workspaceId, linkId } = record;
  return await db.withTenant(workspaceId, { kind: 'reviewer', id: linkId }, async (trx) => {
    if (!(await isOpen(trx, workspaceId))) return null;
    const link = await trx
      .selectFrom('review_links as l')
      .innerJoin('review_sessions as s', (join) =>
        join.onRef('s.workspace_id', '=', 'l.workspace_id').onRef('s.review_link_id', '=', 'l.id'),
      )
      .select(['l.can_decide', 'l.can_comment'])
      .select(
        sql<boolean>`coalesce(s.verified_at > now() - interval '12 hours', false)
          AND NOT coalesce(l.otp_locked_until > now(), false)`.as('fresh'),
      )
      .select(
        sql<string[]>`array(
          SELECT rp.post_id FROM review_link_posts rp
            JOIN posts p ON p.workspace_id = rp.workspace_id AND p.id = rp.post_id
           WHERE rp.workspace_id = l.workspace_id AND rp.review_link_id = l.id AND p.deleted_at IS NULL
           ORDER BY rp.post_id)`.as('post_ids'),
      )
      .where('l.workspace_id', '=', workspaceId)
      .where('l.id', '=', linkId)
      .where('s.id', '=', record.sessionId)
      .executeTakeFirst();
    if (link === undefined) return null;
    return {
      kind: 'reviewer',
      reviewerId: linkId,
      workspaceId,
      postIds: link.post_ids,
      canDecide: link.can_decide,
      canComment: link.can_comment,
      otpVerified: link.fresh,
    };
  });
}
