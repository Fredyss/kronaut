import type { TenantDb } from '@kronaut/db';
import { WORKER, writePostAudit } from '../../access/audit/write.ts';
import type { PostRef } from '../../access/post-access/locks.ts';
import { closeRequest, type VoidReason } from './locked.ts';

const REASON: VoidReason = 'schedule_changed';

// The time the request was for has passed; nobody ended it, so the row names the system.
export async function voidMissedRequest(trx: TenantDb, post: PostRef): Promise<void> {
  const { workspaceId, postId } = post;
  const closing = { state: 'voided', reason: REASON } as const;
  const requestId = await closeRequest(trx, workspaceId, { postId }, closing);
  if (requestId === undefined) return;
  const { post_version } = await trx
    .selectFrom('approval_requests')
    .select('post_version')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', requestId)
    .executeTakeFirstOrThrow();
  await writePostAudit(trx, {
    ctx: { principal: null, ...WORKER },
    post,
    action: 'post.approval_voided',
    postVersion: post_version,
    approvalRequestId: requestId,
    args: { void_reason: REASON },
  });
}
