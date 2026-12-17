import { authorize } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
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

export async function revokeLink(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  id: string,
): Promise<void> {
  ctx.readScope('posts:read', workspaceId).entryGate();
  const link = await trx
    .selectFrom('review_links')
    .select(['id', 'created_by', 'revoked_at'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .executeTakeFirst();
  // A link the caller may not revoke reads as missing, so its id can't be probed.
  if (link === undefined || !(await mayRevoke(trx, ctx, workspaceId, link))) {
    throw new HttpError('not_found', 'Not found.');
  }
  const userId = ctx.session?.userId;
  if (userId === undefined) throw new HttpError('internal', 'The route needs a session.');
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
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action: 'review_link.revoked',
    resourceKind: 'review_link',
    resourceId: id,
    args: {},
  });
}
