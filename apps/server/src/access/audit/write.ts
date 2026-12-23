import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { LockedDestination, PostRef } from '../post-access/locks.ts';

export type AuditCaller = Pick<RequestContext, 'principal' | 'via'>;

export async function auditActor(trx: TenantDb, workspaceId: string, caller: AuditCaller) {
  const { principal, via } = caller;
  const tool = via === null ? {} : { tool: via.tool };
  if (principal?.kind === 'user') {
    return {
      actor_kind: 'user',
      actor_id: principal.userId,
      surface: via?.surface ?? 'ui',
      ...tool,
    };
  }
  if (principal?.kind === 'grant') {
    const { kind } = await trx
      .selectFrom('access_grants')
      .select('kind')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', principal.grantId)
      .executeTakeFirstOrThrow();
    return {
      actor_kind: 'grant',
      actor_id: principal.grantId,
      grant_kind: kind,
      sponsor_user_id: principal.sponsorUserId,
      surface: via?.surface ?? 'api',
      ...tool,
    };
  }
  if (principal?.kind === 'reviewer') {
    return { actor_kind: 'reviewer', actor_id: principal.reviewerId, surface: 'public_link' };
  }
  throw new HttpError('internal', 'No actor is bound to this request.');
}

export type AuditActor =
  | Awaited<ReturnType<typeof auditActor>>
  | { readonly actor_kind: 'system'; readonly actor_id: null; readonly surface: 'worker' };

export interface DestinationAudit {
  readonly ctx: Pick<RequestContext, 'requestId'>;
  readonly actor: AuditActor;
  readonly post: PostRef;
  readonly row: Pick<LockedDestination, 'id' | 'social_account_id'>;
  readonly action: string;
  readonly postVersion: number | null;
  readonly errorCode: string | null;
  readonly correlationId: string;
  readonly args?: Readonly<Record<string, unknown>>;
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
      ...(audit.args === undefined ? {} : { args_summary: JSON.stringify(audit.args) }),
      correlation_id: audit.correlationId,
      request_id: audit.ctx.requestId,
    })
    .execute();
}

export interface PostAudit {
  readonly ctx: RequestContext;
  readonly post: PostRef;
  readonly action: string;
  readonly postVersion: number;
  readonly args?: Readonly<Record<string, unknown>>;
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
      outcome: 'ok',
      ...(audit.args === undefined ? {} : { args_summary: JSON.stringify(audit.args) }),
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
  readonly args: Readonly<Record<string, unknown>>;
}

export async function writeResourceAudit(
  trx: TenantDb,
  ctx: RequestContext,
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
      ...(accountIds === undefined ? {} : { social_account_ids: [...accountIds] }),
      outcome: 'ok',
      args_summary: JSON.stringify(audit.args),
      correlation_id: randomUUID(),
      request_id: ctx.requestId,
    })
    .execute();
}
