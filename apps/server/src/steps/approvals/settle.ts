import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { postApprovedEvent, postRejectedEvent } from '../../identity/webhooks/events.ts';
import type { EffectivePolicy } from '../../policy/approval-policy/policy.ts';
import { announce, closeRequest, type LockedRequest } from './locked.ts';

export type DecisionKind = 'approve' | 'reject' | 'request_changes';

export interface Deciding {
  readonly workspaceId: string;
  readonly request: LockedRequest;
  readonly policy: EffectivePolicy;
}

async function qualifyingApprovals(trx: TenantDb, d: Deciding): Promise<number> {
  const { rows } = await sql<{
    n: number;
  }>`select approval_qualifying_votes(${d.workspaceId}, ${d.request.id}) as n`.execute(trx);
  return rows[0]?.n ?? 0;
}

// A member's and a reviewer's decision close a request the same way.
export async function settle(trx: TenantDb, d: Deciding, decision: DecisionKind): Promise<void> {
  const ref = { postId: d.request.post_id, requestId: d.request.id };
  if (decision !== 'approve') {
    await closeRequest(trx, d.workspaceId, { requestId: d.request.id }, { state: 'rejected' });
    await announce(trx, postRejectedEvent(d.workspaceId, ref));
    return;
  }
  // As in trg_approval_request_guard: an exempt live policy adds no floor to the request's own count.
  const floor = d.policy.mode === 'required' ? d.policy.requiredApprovals : 0;
  const needed = Math.max(d.request.required_approvals, floor);
  if ((await qualifyingApprovals(trx, d)) < needed) return;
  await closeRequest(trx, d.workspaceId, { requestId: d.request.id }, { state: 'approved' });
  await announce(trx, postApprovedEvent(d.workspaceId, ref));
}
