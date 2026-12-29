import { randomUUID } from 'node:crypto';
import type { GrantPrincipal, Principal, ReviewerPrincipal, UserPrincipal } from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { Via } from '../../base/http/request.ts';
import type { LockedDestination, PostRef } from '../post-access/locks.ts';

export type AuditVia = Via | { readonly surface: 'worker' };

type AuditPrincipal =
  | Pick<UserPrincipal, 'kind' | 'userId'>
  | Pick<GrantPrincipal, 'kind' | 'grantId'>
  | Pick<ReviewerPrincipal, 'kind' | 'reviewerId'>
  | Exclude<Principal, UserPrincipal | GrantPrincipal | ReviewerPrincipal>;

export interface AuditCaller {
  readonly principal: AuditPrincipal | null;
  readonly via: AuditVia | null;
}

export interface AuditSource extends AuditCaller {
  readonly requestId: string | null;
}

export const WORKER: Pick<AuditSource, 'via' | 'requestId'> = {
  via: { surface: 'worker' },
  requestId: null,
};

export const WORKER_SOURCE: AuditSource = { ...WORKER, principal: null };

export const OPERATOR_SOURCE: AuditSource = {
  principal: { kind: 'cli' },
  via: null,
  requestId: null,
};

async function grantColumns(trx: TenantDb, workspaceId: string, grantId: string) {
  const { kind, sponsor_user_id } = await trx
    .selectFrom('access_grants')
    .select(['kind', 'sponsor_user_id'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', grantId)
    .executeTakeFirstOrThrow();
  return { actor_kind: 'grant', actor_id: grantId, grant_kind: kind, sponsor_user_id };
}

// A job that finishes what a member or a key asked for: the row names them, and the worker as the surface.
export async function workerActor(trx: TenantDb, workspaceId: string, actor: Actor) {
  const surface = 'worker';
  if (actor.kind === 'user') return { actor_kind: 'user', actor_id: actor.id, surface };
  if (actor.kind === 'grant') {
    return { ...(await grantColumns(trx, workspaceId, actor.id)), surface };
  }
  return { actor_kind: 'system', surface };
}

export async function auditActor(trx: TenantDb, workspaceId: string, caller: AuditCaller) {
  const { principal, via } = caller;
  const tool = via !== null && 'tool' in via ? { tool: via.tool } : {};
  if (principal?.kind === 'user') {
    return {
      actor_kind: 'user',
      actor_id: principal.userId,
      surface: via?.surface ?? 'ui',
      ...tool,
    };
  }
  if (principal?.kind === 'grant') {
    return {
      ...(await grantColumns(trx, workspaceId, principal.grantId)),
      surface: via?.surface ?? 'api',
      ...tool,
    };
  }
  if (principal?.kind === 'reviewer') {
    return { actor_kind: 'reviewer', actor_id: principal.reviewerId, surface: 'public_link' };
  }
  if (principal?.kind === 'cli') return { actor_kind: 'cli', surface: 'cli' };
  if (via?.surface === 'worker') return { actor_kind: 'system', surface: 'worker' };
  throw new HttpError('internal', 'No actor is bound to this request.');
}

export type AuditActor = Awaited<ReturnType<typeof auditActor | typeof workerActor>>;

export interface PolicyBasis {
  readonly version: number | null;
  readonly sources: readonly { readonly id: string; readonly version: number }[];
}

type Args = Readonly<Record<string, unknown>>;

const POLICIES_MAX = 40;

// policy_version holds one number, so a post under several policies names each of them in the summary.
export function decidedUnder(policy: PolicyBasis | undefined, args: Args | undefined) {
  if (policy === undefined) {
    return args === undefined ? {} : { args_summary: JSON.stringify(args) };
  }
  const { version, sources } = policy;
  const policies =
    version === null && sources.length > 0
      ? { policy_count: sources.length, policies: sources.slice(0, POLICIES_MAX) }
      : {};
  return {
    decision: 'allow',
    policy_version: version,
    args_summary: JSON.stringify({ ...args, ...policies }),
  };
}

export interface DestinationAudit {
  readonly ctx: Pick<AuditSource, 'requestId'>;
  readonly actor: AuditActor;
  readonly post: PostRef;
  readonly row: Pick<LockedDestination, 'id' | 'social_account_id'>;
  readonly action: string;
  readonly postVersion: number | null;
  readonly errorCode: string | null;
  readonly correlationId: string;
  readonly args?: Args;
  readonly policy?: PolicyBasis;
  readonly approvalRequestId?: string | undefined;
}

export async function writeDestinationAudit(trx: TenantDb, audit: DestinationAudit): Promise<void> {
  const { post, row } = audit;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: post.workspaceId,
      ...audit.actor,
      action: audit.action,
      resource_kind: 'destination',
      resource_id: row.id,
      post_id: post.postId,
      post_version: audit.postVersion,
      social_account_ids: [row.social_account_id],
      outcome: 'ok',
      error_code: audit.errorCode,
      approval_request_id: audit.approvalRequestId ?? null,
      ...decidedUnder(audit.policy, audit.args),
      correlation_id: audit.correlationId,
      request_id: audit.ctx.requestId,
    })
    .execute();
}

export interface PostAudit {
  readonly ctx: AuditSource;
  readonly post: PostRef;
  readonly action: string;
  readonly postVersion: number;
  readonly args?: Args;
  readonly policy?: PolicyBasis;
  readonly approvalRequestId?: string | undefined;
}

export async function writePostAudit(trx: TenantDb, audit: PostAudit): Promise<void> {
  const { ctx, post } = audit;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: post.workspaceId,
      ...(await auditActor(trx, post.workspaceId, ctx)),
      action: audit.action,
      resource_kind: 'post',
      resource_id: post.postId,
      post_id: post.postId,
      post_version: audit.postVersion,
      approval_request_id: audit.approvalRequestId ?? null,
      outcome: 'ok',
      ...decidedUnder(audit.policy, audit.args),
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
}

export interface ResourceAudit {
  readonly workspaceId: string;
  readonly action: string;
  readonly resourceKind: string;
  readonly resourceId: string;
  readonly accountIds?: readonly string[];
  readonly postId?: string;
  readonly args: Args;
}

export async function writeResourceAudit(
  trx: TenantDb,
  ctx: AuditSource,
  audit: ResourceAudit,
): Promise<void> {
  const { workspaceId, accountIds } = audit;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...(await auditActor(trx, workspaceId, ctx)),
      action: audit.action,
      resource_kind: audit.resourceKind,
      resource_id: audit.resourceId,
      post_id: audit.postId ?? null,
      ...(accountIds === undefined ? {} : { social_account_ids: [...accountIds] }),
      outcome: 'ok',
      args_summary: JSON.stringify(audit.args),
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
}
