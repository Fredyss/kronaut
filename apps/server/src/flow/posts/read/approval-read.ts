import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { iso } from '../../../base/http/time.ts';

export const PostApprovalSchema = z
  .object({
    requestId: z.string(),
    state: z.enum(['open', 'approved', 'rejected', 'voided', 'withdrawn', 'revoked']),
    postVersion: z.number().int(),
    resolvedAt: z.iso.datetime().nullable(),
  })
  .nullable()
  .describe(
    "The post's newest approval request, or null when it has none. publishSummary is draft again after an approval and after a rejection; state tells them apart. postVersion is the post version the request was made at. Equal to the post's version, nothing has happened since; lower, the post was edited, scheduled, unscheduled or canceled since. Only an edit that changes the content or the destinations voids the approval: scheduling then answers approval_required, and a new request is needed.",
  );

export async function loadApproval(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
): Promise<z.output<typeof PostApprovalSchema>> {
  const row = await trx
    .selectFrom('approval_requests')
    .select(['id', 'state', 'post_version', 'resolved_at'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
  if (row === undefined) return null;
  return PostApprovalSchema.parse({
    requestId: encodePublicId('approvalRequest', row.id),
    state: row.state,
    postVersion: row.post_version,
    resolvedAt: iso(row.resolved_at),
  });
}
