import {
  type AccessScope,
  type ApprovalStatus,
  authorize,
  type Decision,
  type Principal,
  type ScopeUnit,
} from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';

export interface SchedulingActor {
  readonly principal: Principal;
  readonly accessScope?: AccessScope | undefined;
  readonly now: Temporal.Instant;
}

export interface SchedulingScope {
  readonly workspaceId: string;
  readonly postId: string;
  readonly units: readonly ScopeUnit[];
}

export function decideSchedule(
  actor: SchedulingActor,
  scope: SchedulingScope,
  approval: ApprovalStatus,
): Decision {
  const { accessScope } = actor;
  return authorize(actor.principal, 'posts:schedule', scope, {
    now: actor.now,
    approval,
    ...(accessScope === undefined ? {} : { accessScope }),
  });
}
