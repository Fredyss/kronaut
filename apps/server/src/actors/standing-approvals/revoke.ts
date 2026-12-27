import { authorize } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { requireChannel } from '../../access/channels/channel-ref.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { endCover, requestEnder } from '../../flow/posts/schedule/standing-end.ts';
import { standingParties } from '../../policy/approval-policy/scheduling-permission/standing.ts';
import { notifyStanding } from '../../records/notifications/write.ts';

async function readStanding(trx: TenantDb, workspaceId: string, id: string) {
  const row = await trx
    .selectFrom('standing_approvals')
    .select(['id', 'social_account_id', 'revoked_at'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .executeTakeFirst();
  if (row === undefined) throw new HttpError('not_found', 'Not found.');
  return row;
}

// Stopping is always safe, so anyone who may cancel posts on the channel may pull this brake (ADR-0084).
async function mayRevoke(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  row: { readonly id: string; readonly social_account_id: string },
): Promise<boolean> {
  const { principal } = ctx;
  if (principal?.kind !== 'user') return false;
  const parties = await standingParties(trx, workspaceId, row.id);
  if (principal.userId === parties.granterId || principal.userId === parties.sponsorId) return true;
  const account = await requireChannel(trx, { workspaceId, accountId: row.social_account_id });
  const unit = {
    ...(account.brand_id === null ? {} : { brandId: account.brand_id }),
    ...(account.location_id === null ? {} : { locationId: account.location_id }),
    socialAccountId: account.id,
  };
  const inputs = {
    now: ctx.now,
    ...(ctx.accessScope === undefined ? {} : { accessScope: ctx.accessScope }),
  };
  const decision = authorize(principal, 'posts:cancel', { workspaceId, units: [unit] }, inputs);
  return decision.kind === 'allow';
}

export async function revokeStanding(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  id: string,
): Promise<void> {
  ctx.readScope('channels:read', workspaceId).entryGate();
  const row = await readStanding(trx, workspaceId, id);
  if (!(await mayRevoke(trx, ctx, workspaceId, row))) {
    throw new HttpError('forbidden', 'You may not revoke this standing approval.');
  }
  if (row.revoked_at !== null) return;
  const userId = ctx.session?.userId;
  if (userId === undefined) throw new HttpError('internal', 'The route needs a session.');
  // Posts are locked before the standing approval, the order scheduling and the claim use. A post the
  // key schedules while this runs is voided at its claim, which sees the revoke.
  const by = await requestEnder(trx, workspaceId, ctx);
  await endCover(trx, by, workspaceId, { kind: 'standing', standingId: id });
  const updated = await trx
    .updateTable('standing_approvals')
    .set({ revoked_at: sql<Date>`now()`, revoked_by_user_id: userId })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .where('revoked_at', 'is', null)
    .executeTakeFirst();
  if (updated.numUpdatedRows === 0n) return;
  const accountId = row.social_account_id;
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action: 'standing_approval.revoked',
    resourceKind: 'standing_approval',
    resourceId: id,
    accountIds: [accountId],
    args: {},
  });
  const parties = await standingParties(trx, workspaceId, id);
  const { provider } = await trx
    .selectFrom('social_accounts')
    .select('provider')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirstOrThrow();
  await notifyStanding(trx, {
    workspaceId,
    kind: 'standing_approval.revoked',
    dedupeKey: `standing_revoked:${id}`,
    provider,
    socialAccountId: accountId,
    postId: null,
    destinationId: null,
    userIds: [parties.granterId, parties.sponsorId],
  });
}
