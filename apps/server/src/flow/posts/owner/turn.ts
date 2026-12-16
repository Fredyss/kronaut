import type { TenantDb } from '@kronaut/db';
import { destinationRows, lockCurrent } from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { feedIssues, repeatIssues } from '../../../base/providers/providers.ts';
import { actAs, type OwnerActing } from './owner.ts';
import {
  needsRequest,
  newestRequest,
  type OwnerAt,
  type OwnerEnv,
  type OwnerTurn,
  requestAsOwner,
  scheduleOrRequest,
} from './owner-schedule.ts';

export type { LocalAt, OwnerAt, OwnerEnv, OwnerTurn } from './owner-schedule.ts';
export { newestRequest, QUEUE } from './owner-schedule.ts';

export type Unattended = 'repeat' | 'feed';

export type TurnOutcome = 'scheduled' | 'requested' | 'idle';

export async function openTurn(
  trx: TenantDb,
  env: OwnerEnv,
  acting: OwnerActing,
  postId: string,
): Promise<OwnerTurn> {
  const { workspaceId } = env;
  const locked = await lockCurrent(trx, workspaceId, postId);
  const units = await postUnits(trx, workspaceId, locked);
  acting.decide('posts:schedule', { workspaceId, postId: locked.id, units }, 'approved');
  await actAs(trx, acting.actor);
  return { env, acting, locked, units };
}

// ADR-0064 and ADR-0066: a job never schedules to these channels, even when someone added one later.
async function refuseIneligible(trx: TenantDb, turn: OwnerTurn, kind: Unattended) {
  const { env, locked } = turn;
  const rows = await destinationRows(trx, env.workspaceId, locked.id).execute();
  const details =
    kind === 'repeat' ? repeatIssues(env.providers, rows) : feedIssues(env.providers, rows);
  if (details.length > 0) {
    throw new HttpError('preflight_failed', 'The post did not pass preflight.', { details });
  }
}

async function agentDirty(trx: TenantDb, turn: OwnerTurn): Promise<boolean> {
  const { agent_dirty } = await trx
    .selectFrom('posts')
    .select('agent_dirty')
    .where('workspace_id', '=', turn.env.workspaceId)
    .where('id', '=', turn.locked.id)
    .executeTakeFirstOrThrow();
  return agent_dirty;
}

// A request someone rejected, withdrew or voided is theirs to follow up; the owner asks only once.
export async function takeTurn(
  trx: TenantDb,
  turn: OwnerTurn,
  at: OwnerAt,
  kind: Unattended,
): Promise<TurnOutcome> {
  await refuseIneligible(trx, turn, kind);
  const newest = await newestRequest(trx, turn.env.workspaceId, turn.locked.id);
  if (newest !== undefined && newest.state !== 'approved') return 'idle';
  if (newest !== undefined) return await scheduleOrRequest(trx, turn, at);
  return (await needsRequest(trx, turn, await agentDirty(trx, turn)))
    ? await requestAsOwner(trx, turn, at)
    : await scheduleOrRequest(trx, turn, at);
}

export async function resumeTurn(
  trx: TenantDb,
  turn: OwnerTurn,
  at: OwnerAt,
  kind: Unattended,
): Promise<TurnOutcome> {
  const newest = await newestRequest(trx, turn.env.workspaceId, turn.locked.id);
  if (newest?.state !== 'approved') return 'idle';
  return await takeTurn(trx, turn, at, kind);
}
