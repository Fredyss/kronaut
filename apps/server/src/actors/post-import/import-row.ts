import { decodePublicId, type ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import {
  type CurrentPost,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
} from '../../access/post-access/locks.ts';
import { postUnits } from '../../access/post-access/units.ts';
import { HttpError } from '../../base/http/errors.ts';
import { hidesGroups } from '../../base/http/grant-scopes.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { authorOf, insertDraft } from '../../flow/posts/draft/create.ts';
import { openApprovalRequest } from '../../flow/posts/schedule/approval-request.ts';
import type { DamagedMedia } from '../../flow/posts/schedule/content.ts';
import { authorizeSchedule } from '../../flow/posts/schedule/permission.ts';
import { scheduleLocked } from '../../flow/posts/schedule/schedule.ts';
import type { ImportRowBody, RowOutcome, RowSchedule } from './input.ts';

export interface ImportEnv {
  readonly ctx: Pick<
    RequestContext,
    'principal' | 'accessScope' | 'now' | 'authorize' | 'via' | 'requestId'
  >;
  readonly providers: ProviderRegistry;
  readonly workspaceId: string;
  readonly damaged: DamagedMedia;
}

export interface RowDone {
  readonly outcome: RowOutcome;
  readonly postId: string;
}

interface RowTurn {
  readonly env: ImportEnv;
  readonly locked: CurrentPost;
  readonly units: readonly ScopeUnit[];
  readonly stored: readonly LockedDestination[];
}

// A refusal counts the destinations as the saved post lists them, and the caller knows only the order of the row.
function inRowOrder(err: unknown, { destinations }: ImportRowBody, { stored }: RowTurn): unknown {
  if (!(err instanceof HttpError) || err.details === undefined) return err;
  const sent = (index: number) =>
    destinations.findIndex(
      ({ accountId, publishType }) =>
        publishType === stored[index]?.publish_type &&
        decodePublicId('socialAccount', accountId) === stored[index]?.social_account_id,
    );
  const details = err.details.map((detail) => ({
    ...detail,
    path: detail.path.replace(/(?<=^destinations\.)\d+/, (index) => `${sent(Number(index))}`),
  }));
  return new HttpError(err.code, err.message, { details });
}

async function scheduleRow(trx: TenantDb, turn: RowTurn, schedule: RowSchedule) {
  const { env, locked, units, stored } = turn;
  const { ctx, providers, workspaceId, damaged } = env;
  const permission = await authorizeSchedule(trx, ctx, { workspaceId, locked, units });
  const body = { ...schedule, expectedVersion: locked.version };
  await scheduleLocked(
    trx,
    {
      ...{ providers, now: ctx.now, workspaceId, locked, permission, body },
      ...{ damaged, via: ctx.via, requestId: ctx.requestId },
    },
    stored,
  );
}

async function requestRow(trx: TenantDb, turn: RowTurn, schedule: RowSchedule) {
  const { env, locked, units } = turn;
  const { ctx, providers, workspaceId, damaged } = env;
  ctx.authorize('posts:submit', { workspaceId, postId: locked.id, units });
  await openApprovalRequest(trx, ctx, {
    providers,
    workspaceId,
    locked,
    schedule:
      schedule.mode === 'instant'
        ? { scheduleLocal: schedule.scheduleLocal, scheduleTz: schedule.scheduleTz }
        : undefined,
    note: undefined,
    damaged,
  });
}

async function scheduleOrRequest(
  trx: TenantDb,
  turn: RowTurn,
  schedule: RowSchedule,
  index: number,
): Promise<RowOutcome> {
  const point = sql.raw(`import_schedule_${index}`);
  await sql`savepoint ${point}`.execute(trx);
  try {
    await scheduleRow(trx, turn, schedule);
    await sql`release savepoint ${point}`.execute(trx);
    return 'scheduled';
  } catch (err) {
    if (!(err instanceof HttpError) || err.code !== 'approval_required') throw err;
    await sql`rollback to savepoint ${point}`.execute(trx);
    await requestRow(trx, turn, schedule);
    return 'requested';
  }
}

export async function importRow(
  trx: TenantDb,
  env: ImportEnv,
  row: ImportRowBody,
  index: number,
): Promise<RowDone> {
  const { ctx, providers, workspaceId } = env;
  const postId = await insertDraft(trx, providers, {
    workspaceId,
    body: { items: row.items, destinations: row.destinations },
    columns: { schedule_mode: 'unscheduled', ...authorOf(ctx.principal), origin: 'import' },
    ignoreGroupPicks: hidesGroups(ctx.principal),
    authorize: (units) => ctx.authorize('posts:draft', { workspaceId, units }),
  });
  const locked = await lockCurrent(trx, workspaceId, postId);
  const turn = {
    ...{ env, locked, units: await postUnits(trx, workspaceId, locked) },
    stored: await lockDestinations(trx, workspaceId, postId),
  };
  try {
    return { outcome: await scheduleOrRequest(trx, turn, row.schedule, index), postId };
  } catch (err) {
    throw inRowOrder(err, row, turn);
  }
}
