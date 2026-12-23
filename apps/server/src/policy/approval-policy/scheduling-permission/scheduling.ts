import type { ApprovalStatus, Decision, DenyCode, Schedule } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { ContentProof } from '../content-proof.ts';
import { type EffectivePolicy, postPolicy } from '../policy.ts';
import { type Binding, type BindingTarget, loadBindings } from './bindings.ts';
import { decideSchedule, type SchedulingActor, type SchedulingScope } from './decide.ts';
import { withinApprovedSchedule } from './slot.ts';
import { standingCover } from './standing.ts';
import { statusUnder } from './status.ts';

export interface Denied {
  readonly kind: 'denied';
  readonly code: DenyCode;
}

export interface Standing {
  readonly kind: 'allowed' | 'needs_approval';
  readonly actor: SchedulingActor;
  readonly scope: SchedulingScope;
  readonly policy: ApprovalStatus;
  readonly effective: EffectivePolicy;
}

export type BeforeFreeze = Denied | Standing;

export interface FrozenContent {
  readonly id: string;
  readonly proof: ContentProof;
  readonly agentAuthored: boolean;
}

export interface SchedulingTarget extends BindingTarget {
  readonly accountId: string;
}

export interface AfterFreezeInput {
  readonly before: Standing;
  readonly targets: readonly SchedulingTarget[];
  readonly frozen: readonly FrozenContent[];
  readonly schedules: ReadonlyMap<string, Pick<Schedule, 'local' | 'tz' | 'at'>>;
  readonly standingAllowed: boolean;
}

export type SchedulingVerdict =
  | {
      readonly kind: 'allowed';
      readonly approval: ApprovalStatus;
      readonly bindings: ReadonlyMap<string, Binding>;
      readonly standing: ReadonlyMap<string, string>;
    }
  | { readonly kind: 'needs_approval'; readonly reason: 'policy' | 'agent_content' }
  | { readonly kind: 'outside_approved_schedule' }
  | Denied;

interface Resolved {
  readonly approval: ApprovalStatus;
  readonly bindings: ReadonlyMap<string, Binding>;
}

const NONE: ReadonlyMap<string, string> = new Map();
const OUTSIDE: SchedulingVerdict = { kind: 'outside_approved_schedule' };
const NEEDS_POLICY: SchedulingVerdict = { kind: 'needs_approval', reason: 'policy' };
const NEEDS_AGENT: SchedulingVerdict = { kind: 'needs_approval', reason: 'agent_content' };

function denied(decision: Extract<Decision, { kind: 'deny' }>): Denied {
  return { kind: 'denied', code: decision.code };
}

export async function checkBeforeFreeze(
  trx: TenantDb,
  actor: SchedulingActor,
  scope: SchedulingScope,
): Promise<BeforeFreeze> {
  const effective = await postPolicy(trx, scope.workspaceId, scope.postId);
  const policy = statusUnder(effective);
  const decision = decideSchedule(actor, scope, policy);
  if (decision.kind === 'deny') return denied(decision);
  const kind = decision.kind === 'require_approval' ? 'needs_approval' : 'allowed';
  return { kind, actor, scope, policy, effective };
}

async function resolveApproval(
  trx: TenantDb,
  input: AfterFreezeInput,
): Promise<Resolved | undefined> {
  const { before } = input;
  const { workspaceId, postId } = before.scope;
  const loaded = await loadBindings(trx, { workspaceId, postId, targets: input.targets });
  const matched = input.frozen.every((f) => loaded.get(f.id)?.contentHash.equals(f.proof.hash));
  if (!matched) return { approval: before.policy, bindings: new Map() };
  const outside = [...loaded].some(([id, { slot }]) => {
    const schedule = input.schedules.get(id);
    return slot !== null && (schedule === undefined || !withinApprovedSchedule(schedule, slot));
  });
  if (outside && before.policy === 'exempt') return { approval: 'exempt', bindings: new Map() };
  if (outside) return undefined;
  return { approval: 'approved', bindings: loaded };
}

async function coverOf(trx: TenantDb, input: AfterFreezeInput) {
  const { principal } = input.before.actor;
  if (principal.kind !== 'grant' || !input.standingAllowed) return undefined;
  const targets = input.targets.flatMap(({ id, accountId }) => {
    const at = input.schedules.get(id)?.at;
    return at === undefined ? [] : [{ id, accountId, at }];
  });
  if (targets.length !== input.targets.length) return undefined;
  const { workspaceId } = input.before.scope;
  return await standingCover(trx, { workspaceId, grantId: principal.grantId, targets });
}

async function underStanding(
  trx: TenantDb,
  input: AfterFreezeInput,
): Promise<SchedulingVerdict | undefined> {
  const standing = await coverOf(trx, input);
  if (standing === undefined) return undefined;
  const decision = decideSchedule(input.before.actor, input.before.scope, 'approved');
  if (decision.kind === 'deny') return denied(decision);
  return { kind: 'allowed', approval: 'approved', bindings: new Map(), standing };
}

export async function checkAfterFreeze(
  trx: TenantDb,
  input: AfterFreezeInput,
): Promise<SchedulingVerdict> {
  const resolved = await resolveApproval(trx, input);
  if (resolved?.approval !== 'approved') {
    const covered = await underStanding(trx, input);
    if (covered !== undefined) return covered;
  }
  if (resolved === undefined) return OUTSIDE;
  const decision = decideSchedule(input.before.actor, input.before.scope, resolved.approval);
  if (decision.kind === 'deny') return denied(decision);
  if (decision.kind === 'require_approval') return NEEDS_POLICY;
  if (resolved.approval !== 'approved' && input.frozen.some((f) => f.agentAuthored)) {
    return NEEDS_AGENT;
  }
  return { kind: 'allowed', ...resolved, standing: NONE };
}
