import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { auditActor } from '../../access/audit/write.ts';
import type { RequestContext } from '../../base/http/request.ts';

export interface StandingAudit {
  readonly workspaceId: string;
  readonly action: 'standing_approval.granted' | 'standing_approval.revoked';
  readonly standingId: string;
  readonly accountId: string;
  readonly args: Readonly<Record<string, unknown>>;
}

export async function auditStanding(
  trx: TenantDb,
  ctx: RequestContext,
  audit: StandingAudit,
): Promise<void> {
  const { workspaceId } = audit;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...(await auditActor(trx, workspaceId, ctx)),
      action: audit.action,
      resource_kind: 'standing_approval',
      resource_id: audit.standingId,
      social_account_ids: [audit.accountId],
      outcome: 'ok',
      args_summary: JSON.stringify(audit.args),
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
}
