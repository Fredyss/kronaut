import { authorize } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type AuditSource, writeResourceAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { linkVisible } from './store.ts';
import { linkPostIds, postsUnits } from './units.ts';

// Ending a link only takes access away, so whoever could have made it may revoke it, as may its creator.
async function mayRevoke(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  link: { readonly id: string; readonly created_by: string },
): Promise<boolean> {
  const { principal } = ctx;
  if (principal?.kind !== 'user') return false;
  if (principal.userId === link.created_by) return true;
  const units = await postsUnits(trx, workspaceId, await linkPostIds(trx, workspaceId, link.id));
  const inputs = {
    now: ctx.now,
    ...(ctx.accessScope === undefined ? {} : { accessScope: ctx.accessScope }),
  };
  return (
    authorize(principal, 'review_links:create', { workspaceId, units }, inputs).kind === 'allow'
  );
}

// A link that is already revoked stays as it is, without a second audit row.
export async function endLink(
  trx: TenantDb,
  by: AuditSource,
  link: { readonly workspaceId: string; readonly id: string },
  userId: string,
): Promise<void> {
  const { workspaceId, id } = link;
  const updated = await trx
    .updateTable('review_links')
    .set({ revoked_at: sql<Date>`now()`, revoked_by: userId })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .where('revoked_at', 'is', null)
    .executeTakeFirst();
  if (updated.numUpdatedRows === 0n) return;
  await trx
    .deleteFrom('review_sessions')
    .where('workspace_id', '=', workspaceId)
    .where('review_link_id', '=', id)
    .execute();
  await writeResourceAudit(trx, by, {
    workspaceId,
    action: 'review_link.revoked',
    resourceKind: 'review_link',
    resourceId: id,
    args: {},
  });
}

export async function revokeLink(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  id: string,
): Promise<void> {
  const scope = ctx.readScope('posts:read', workspaceId).filter();
  const link = await trx
    .selectFrom('review_links')
    .select(['id', 'created_by', 'revoked_at'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .executeTakeFirst();
  const filter = {
    workspaceId,
    id,
    scope,
    ...(ctx.session === null ? {} : { creatorId: ctx.session.userId }),
  };
  // A link the caller may not revoke, or the list hides from them, reads as missing, so its id can't be probed.
  if (
    link === undefined ||
    !(await linkVisible(trx, filter)) ||
    !(await mayRevoke(trx, ctx, workspaceId, link))
  ) {
    throw new HttpError('not_found', 'Not found.');
  }
  const userId = ctx.session?.userId;
  if (userId === undefined) throw new HttpError('internal', 'The route needs a session.');
  await endLink(trx, ctx, { workspaceId, id }, userId);
}
