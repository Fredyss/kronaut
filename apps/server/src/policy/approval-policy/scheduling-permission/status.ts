import type { ApprovalStatus } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { type EffectivePolicy, postPolicy } from '../policy.ts';

export function statusUnder(policy: EffectivePolicy): ApprovalStatus {
  return policy.mode === 'none' ? 'exempt' : 'missing';
}

export async function approvalStatus(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
  approvalRequestId: string | null,
): Promise<ApprovalStatus> {
  if (approvalRequestId !== null) {
    const request = await trx
      .selectFrom('approval_requests')
      .select('state')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', approvalRequestId)
      .executeTakeFirst();
    if (request?.state === 'approved') return 'approved';
  }
  return statusUnder(await postPolicy(trx, workspaceId, postId));
}
