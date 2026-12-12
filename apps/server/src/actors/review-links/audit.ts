import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { auditActor } from '../../access/audit/write.ts';
import type { RequestContext } from '../../base/http/request.ts';

export interface LinkAudit {
  readonly workspaceId: string;
  readonly action: 'review_link.created' | 'review_link.revoked';
  readonly linkId: string;
  readonly args: Readonly<Record<string, unknown>>;
}

export async function auditLink(
  trx: TenantDb,
  ctx: RequestContext,
  audit: LinkAudit,
): Promise<void> {
  const { workspaceId } = audit;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...(await auditActor(trx, workspaceId, ctx)),
      action: audit.action,
      resource_kind: 'review_link',
      resource_id: audit.linkId,
      outcome: 'ok',
      args_summary: JSON.stringify(audit.args),
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
}
