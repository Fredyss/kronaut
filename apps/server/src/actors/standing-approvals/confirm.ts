import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { requireChannel } from '../../access/channels/channel-ref.ts';
import { requireOpenSession } from '../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { channelPolicy } from '../../policy/approval-policy/policy.ts';
import { mayCover } from './grant.ts';

const PATH = 'params.standingApprovalId';

function refusal(code: 'ended' | 'agent_paused' | 'granter', message: string): HttpError {
  return new HttpError('conflict', message, { details: [{ path: PATH, code }] });
}

function readPaused(trx: TenantDb, workspaceId: string, id: string) {
  return trx
    .selectFrom('standing_approvals as s')
    .innerJoin('access_grants as g', (join) =>
      join.onRef('g.workspace_id', '=', 's.workspace_id').onRef('g.id', '=', 's.grant_id'),
    )
    .select([
      's.social_account_id',
      's.grant_id',
      's.paused_at',
      'g.paused_at as agent_paused_at',
      'g.sponsor_user_id',
      's.granted_by_user_id',
      sql<boolean>`standing_granter_qualifies(s.workspace_id, s.granted_by_user_id,
        s.social_account_id)`.as('granter_qualifies'),
      sql<boolean>`s.revoked_at is not null or s.window_end <= now()
        or access_grant_ended(s.workspace_id, s.grant_id)`.as('ended'),
    ])
    .where('s.workspace_id', '=', workspaceId)
    .where('s.id', '=', id)
    .forUpdate('s')
    .executeTakeFirst();
}

type Paused = NonNullable<Awaited<ReturnType<typeof readPaused>>>;

// The cover is judged by whoever granted it, so nobody's confirmation helps once that person may not.
async function granterStillCounts(trx: TenantDb, workspaceId: string, row: Paused) {
  if (!row.granter_qualifies) return false;
  if (row.granted_by_user_id !== row.sponsor_user_id) return true;
  const channel = await requireChannel(trx, { workspaceId, accountId: row.social_account_id });
  return (await channelPolicy(trx, workspaceId, channel.brand_id)).allowSelfApproval;
}

// An owner or admin who could grant the same one today; whoever granted it stays its granter (ADR-0111).
export async function confirmStanding(
  trx: TenantDb,
  ctx: RequestContext,
  target: { readonly workspaceId: string; readonly id: string },
  providers: ProviderRegistry,
): Promise<void> {
  const { workspaceId, id } = target;
  ctx.authorize('grants:manage', { workspaceId });
  await requireOpenSession(trx, ctx.session);
  const row = await readPaused(trx, workspaceId, id);
  if (row === undefined) throw new HttpError('not_found', 'Not found.');
  const accountId = row.social_account_id;
  const waits = !row.ended && row.paused_at !== null;
  if (waits && !(await granterStillCounts(trx, workspaceId, row))) {
    throw refusal(
      'granter',
      'Whoever granted it may no longer do so. Revoke it, and let someone who may approve grant a new one.',
    );
  }
  await mayCover(trx, ctx, {
    workspaceId,
    accountId,
    path: PATH,
    sponsorId: row.sponsor_user_id,
    providers,
  });
  if (row.ended) throw refusal('ended', 'It has ended and can no longer be confirmed.');
  if (row.paused_at === null) return;
  if (row.agent_paused_at !== null) throw refusal('agent_paused', 'Confirm the agent first.');
  await trx
    .updateTable('standing_approvals')
    .set({ paused_at: null })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .execute();
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action: 'standing_approval.confirmed',
    resourceKind: 'standing_approval',
    resourceId: id,
    accountIds: [accountId],
    args: { grant_id: row.grant_id },
  });
}
