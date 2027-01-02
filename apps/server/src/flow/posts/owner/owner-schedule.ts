import type { ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { WORKER } from '../../../access/audit/write.ts';
import { type CurrentPost, lockDestinations } from '../../../access/post-access/locks.ts';
import { HttpError } from '../../../base/http/errors.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { checkBeforeFreeze } from '../../../policy/approval-policy/scheduling-permission/scheduling.ts';
import { openApprovalRequest } from '../schedule/approval-request.ts';
import { LEFT_TO_PUBLISH } from '../schedule/content.ts';
import { authorizeSchedule } from '../schedule/permission.ts';
import { scheduleLocked } from '../schedule/schedule.ts';
import { type OwnerActing, OwnerLost } from './owner.ts';

export interface OwnerEnv {
  readonly providers: ProviderRegistry;
  readonly now: Temporal.Instant;
  readonly workspaceId: string;
}

export interface OwnerTurn {
  readonly env: OwnerEnv;
  readonly acting: OwnerActing;
  readonly locked: CurrentPost;
  readonly units: readonly ScopeUnit[];
}

export interface LocalAt {
  readonly scheduleLocal: string;
  readonly scheduleTz: string;
}

export const QUEUE = { mode: 'queue' } as const;

export type OwnerAt = LocalAt | typeof QUEUE;

function bodyOf(at: OwnerAt, expectedVersion: number) {
  if ('mode' in at) return { mode: at.mode, expectedVersion };
  return { mode: 'instant' as const, expectedVersion, ...at };
}

const ownerLost = () => new OwnerLost();

async function scheduleAsOwner(trx: TenantDb, turn: OwnerTurn, at: OwnerAt) {
  const { env, locked, units, acting } = turn;
  const { workspaceId } = env;
  const scope = { workspaceId, locked, units };
  const permission = await authorizeSchedule(trx, acting, scope, ownerLost);
  const rows = await lockDestinations(trx, workspaceId, locked.id);
  const body = bodyOf(at, locked.version);
  const run = {
    ...{ ...env, ...WORKER, locked, permission, body },
    ...{ damaged: LEFT_TO_PUBLISH, onDenied: ownerLost },
  };
  await scheduleLocked(trx, run, rows);
  return 'scheduled' as const;
}

// A queue post's slots differ per channel, so its request binds no time, as in the CSV import.
export async function requestAsOwner(trx: TenantDb, turn: OwnerTurn, at: OwnerAt) {
  const { env, locked, units, acting } = turn;
  acting.authorize('posts:submit', { workspaceId: env.workspaceId, postId: locked.id, units });
  const requester = { ...WORKER, principal: acting.principal, now: acting.now };
  await openApprovalRequest(trx, requester, {
    providers: env.providers,
    workspaceId: env.workspaceId,
    locked,
    schedule: 'mode' in at ? undefined : at,
    note: undefined,
    damaged: LEFT_TO_PUBLISH,
  });
  return 'requested' as const;
}

// An approval covers the content and time it was given for (ADR-0011); after an edit the owner asks again.
export async function scheduleOrRequest(trx: TenantDb, turn: OwnerTurn, at: OwnerAt) {
  await sql`savepoint owner_schedule`.execute(trx);
  try {
    const outcome = await scheduleAsOwner(trx, turn, at);
    await sql`release savepoint owner_schedule`.execute(trx);
    return outcome;
  } catch (err) {
    if (!(err instanceof HttpError) || err.code !== 'approval_required') throw err;
    await sql`rollback to savepoint owner_schedule`.execute(trx);
    return await requestAsOwner(trx, turn, at);
  }
}

export async function needsRequest(
  trx: TenantDb,
  turn: OwnerTurn,
  agentDirty: boolean,
): Promise<boolean> {
  const { env, locked, units, acting } = turn;
  const scope = { workspaceId: env.workspaceId, postId: locked.id, units };
  const before = await checkBeforeFreeze(trx, acting, scope);
  if (before.kind === 'denied') throw ownerLost();
  return before.kind === 'needs_approval' || agentDirty;
}

export async function newestRequest(trx: TenantDb, workspaceId: string, postId: string) {
  return await trx
    .selectFrom('approval_requests')
    .select(['id', 'state'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
}
