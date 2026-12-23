import type { ApprovalStatus, DenyCode, Principal, ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { CurrentPost, LockedDestination } from '../../../access/post-access/locks.ts';
import { denyError, HttpError } from '../../../base/http/errors.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import type { Binding } from '../../../policy/approval-policy/scheduling-permission/bindings.ts';
import {
  checkBeforeFreeze,
  type SchedulingVerdict,
  type Standing,
} from '../../../policy/approval-policy/scheduling-permission/scheduling.ts';

export type ScheduleActor = Pick<RequestContext, 'principal' | 'accessScope' | 'now' | 'authorize'>;

export interface ScheduleScope {
  readonly workspaceId: string;
  readonly locked: CurrentPost;
  readonly units: readonly ScopeUnit[];
}

export type OnDenied = (code: DenyCode) => Error;

export interface Granted {
  readonly approval: ApprovalStatus;
  readonly bindings: ReadonlyMap<string, Binding>;
  readonly standing: ReadonlyMap<string, string>;
}

const NEEDS_APPROVAL = {
  policy: 'This action needs an approved request first.',
  agent_content: 'Agent-written content needs an approval.',
} as const;

// The caller's own authorize turns a denial into its own error and settles the route's owed check.
export async function authorizeSchedule(
  trx: TenantDb,
  ctx: ScheduleActor,
  { workspaceId, locked, units }: ScheduleScope,
  onDenied: OnDenied = denyError,
): Promise<Standing> {
  const scope = { workspaceId, postId: locked.id, units };
  ctx.authorize('posts:schedule', scope, { approval: 'approved' });
  const { principal, accessScope, now } = ctx;
  if (principal === null) throw new HttpError('internal', 'No principal is bound to this request.');
  const before = await checkBeforeFreeze(trx, { principal, accessScope, now }, scope);
  if (before.kind === 'denied') throw onDenied(before.code);
  return before;
}

export function granted(verdict: SchedulingVerdict, onDenied: OnDenied = denyError): Granted {
  switch (verdict.kind) {
    case 'allowed':
      return verdict;
    case 'outside_approved_schedule':
    case 'rest_too_late':
      throw unprocessable([{ path: 'body.scheduleLocal', code: verdict.kind }]);
    case 'needs_approval':
      throw new HttpError('approval_required', NEEDS_APPROVAL[verdict.reason]);
    case 'denied':
      throw onDenied(verdict.code);
  }
}

// Going back to draft or to a new schedule drops a cancel that was only recorded, so a key could undo a person's stop.
export function refuseAskedCancel(
  principal: Principal | null,
  rows: readonly LockedDestination[],
): void {
  if (principal?.kind === 'user' || rows.every((row) => row.cancel_requested_at === null)) return;
  throw new HttpError(
    'conflict',
    'Someone asked to cancel this, so only a person can send it again or take it back to draft.',
  );
}
