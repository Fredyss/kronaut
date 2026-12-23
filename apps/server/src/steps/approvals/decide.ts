import { defineRoute } from '@kronaut/contract';
import type { UserPrincipal } from '@kronaut/core';
import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { writePostAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { ConsentBody } from '../../policy/approval-policy/consent/consent-settings.ts';
import { postPolicy } from '../../policy/approval-policy/policy.ts';
import { approvalConsents, recordApprovalConsents } from './decide-consent.ts';
import { ApprovalRequestSchema, readRequest } from './dto.ts';
import { lockRequest, RequestParams } from './locked.ts';
import { requestingUser } from './requester.ts';
import { type Deciding, type DecisionKind, settle } from './settle.ts';

const DECISION_UNIQUE = 'approval_decisions_workspace_id_request_id_user_id_key';

const decideRoute = defineRoute({
  id: 'approvals.decide',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/approval-requests/:requestId/decisions',
  auth: ['session'],
  action: 'approvals:decide',
  params: RequestParams,
  body: z.strictObject({
    decision: z.enum(['approve', 'reject', 'request_changes']),
    consent: ConsentBody.optional(),
  }),
  response: ApprovalRequestSchema,
  idempotency: true,
  summary: 'Decide an approval request',
  description:
    "Records the caller's decision on an open request. Approve closes it as approved once the qualifying approvals reach the greater of the request's and the live policy's count; reject and request_changes close it as rejected. An approve carries consent, keyed by destination id, with the choices for every destination whose provider asks a person for them (the channel's live options); one missing is 422 unprocessable setting_required at body.consent.<destinationId>.<field>. Reject and request_changes carry none.",
  tags: ['approvals'],
});

function actingUser(ctx: RequestContext): UserPrincipal {
  const principal = ctx.principal;
  if (principal?.kind !== 'user')
    throw new HttpError('internal', 'No user is bound to this request.');
  return principal;
}

function snapshotAllowsSelf(snapshot: unknown): boolean {
  return (
    typeof snapshot === 'object' &&
    snapshot !== null &&
    (snapshot as { allow_self_approval?: unknown }).allow_self_approval === true
  );
}

function isDuplicate(err: unknown): boolean {
  const { code, constraint } = err as { code?: unknown; constraint?: unknown };
  return code === '23505' && constraint === DECISION_UNIQUE;
}

async function insertDecision(
  trx: TenantDb,
  { workspaceId, request }: Deciding,
  user: UserPrincipal,
  decision: DecisionKind,
): Promise<void> {
  try {
    await trx
      .insertInto('approval_decisions')
      .values({
        workspace_id: workspaceId,
        request_id: request.id,
        decision,
        approver_kind: 'user',
        user_id: user.userId,
        session_reauth_at: toDate(user.authenticatedAt),
      })
      .execute();
  } catch (err) {
    if (isDuplicate(err)) throw new HttpError('conflict', 'You already decided this request.');
    throw err;
  }
}

export interface DecideRouteDeps {
  readonly providers: ProviderRegistry;
}

export function decideRoutes(deps: DecideRouteDeps): BoundRoute[] {
  return [
    bindRoute(decideRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const requestId = pathId('approvalRequest', params.requestId);
      const request = await ctx.tenant(async (trx) => {
        const { locked, units, request } = await lockRequest(trx, workspaceId, requestId);
        const user = actingUser(ctx);
        const policy = await postPolicy(trx, workspaceId, locked.id);
        const allowSelf = policy.allowSelfApproval && snapshotAllowsSelf(request.policy_snapshot);
        ctx.authorize(
          'approvals:decide',
          { workspaceId, postId: locked.id, units },
          {
            isRequester: requestingUser(request) === user.userId,
            allowSelfApproval: allowSelf,
          },
        );
        if (request.state !== 'open') {
          throw new HttpError('conflict', 'The approval request is already closed.');
        }
        const deciding = { workspaceId, request, policy };
        const consented = { workspaceId, requestId, decision: body.decision, given: body.consent };
        const consents = await approvalConsents(trx, deps.providers, consented);
        await insertDecision(trx, deciding, user, body.decision);
        await recordApprovalConsents(trx, consented, user.userId, consents);
        await settle(trx, deciding, body.decision);
        const reader = { workspaceId, viewer: ctx.principal, providers: deps.providers };
        const result = await readRequest(trx, reader, requestId);
        await writePostAudit(trx, {
          ctx,
          post: { workspaceId, postId: locked.id },
          action: 'post.approval_decided',
          postVersion: request.post_version,
          policy,
          approvalRequestId: requestId,
          args: { decision: body.decision, state: result.state },
        });
        return result;
      });
      return { body: request };
    }),
  ];
}
