import { defineRoute } from '@kronaut/contract';
import { writePostAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { postPolicy } from '../../policy/approval-policy/policy.ts';
import { type ApprovalReadDeps, ApprovalRequestSchema, readRequest } from './dto.ts';
import { closeRequest, lockRequest, RequestParams } from './locked.ts';
import { openedRequest } from './requester.ts';

const withdrawRoute = defineRoute({
  id: 'approvals.withdraw',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/approval-requests/:requestId/withdraw',
  auth: ['session', 'grant'],
  action: 'posts:submit',
  params: RequestParams,
  response: ApprovalRequestSchema,
  idempotency: true,
  summary: 'Withdraw an approval request',
  description:
    'The requester closes their own open request as withdrawn; the post goes back to an editable draft.',
  tags: ['approvals'],
});

export function withdrawRoutes(deps: ApprovalReadDeps): BoundRoute[] {
  return [
    bindRoute(withdrawRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const requestId = pathId('approvalRequest', params.requestId);
      const request = await ctx.tenant(async (trx) => {
        const { locked, units, request } = await lockRequest(trx, workspaceId, requestId);
        ctx.authorize('posts:submit', { workspaceId, postId: locked.id, units });
        if (!openedRequest(ctx.principal, request)) {
          throw new HttpError('forbidden', 'Only the requester can withdraw an approval request.');
        }
        if (request.state !== 'open') {
          throw new HttpError('conflict', 'The approval request is already closed.');
        }
        await closeRequest(trx, workspaceId, { requestId }, { state: 'withdrawn' });
        await writePostAudit(trx, {
          ctx,
          post: { workspaceId, postId: locked.id },
          action: 'post.approval_withdrawn',
          postVersion: request.post_version,
          policy: await postPolicy(trx, workspaceId, locked.id),
          approvalRequestId: requestId,
        });
        const reader = { workspaceId, viewer: ctx.principal, providers: deps.providers };
        return await readRequest(trx, reader, requestId);
      });
      return { body: request };
    }),
  ];
}
