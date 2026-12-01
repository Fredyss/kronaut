import type { ApprovalStatus } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { postPolicy } from '../policy.ts';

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
  const policy = await postPolicy(trx, workspaceId, postId);
  return policy.mode === 'none' ? 'exempt' : 'missing';
}
