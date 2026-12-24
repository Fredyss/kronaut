import { nextOccurrence, occurrenceAt, type RulePosition, resolveLocal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { plainLocal } from '../../base/http/time.ts';
import { clonePost } from '../../flow/posts/draft/clone.ts';
import { ownerActing } from '../../flow/posts/owner/owner.ts';
import {
  type LocalAt,
  type OwnerEnv,
  type OwnerTurn,
  openTurn,
  takeTurn,
} from '../../flow/posts/owner/turn.ts';
import { voidMissedRequest } from '../../steps/approvals/missed.ts';
import {
  auditSeriesSystem,
  latestOccurrence,
  type Occurrence,
  occurrenceInstant,
  ruleSeriesOf,
  type SeriesRow,
} from './store.ts';

export type StepOutcome = 'idle' | 'cloned' | 'requested' | 'scheduled' | 'ended';

export type StepEnv = OwnerEnv;

interface Turn extends OwnerTurn {
  readonly row: SeriesRow;
  readonly latest: Occurrence;
}

type EndReason = 'count_reached' | 'until_passed' | 'occurrences_deleted' | null;

async function end(trx: TenantDb, env: StepEnv, row: SeriesRow, reason: EndReason) {
  await trx
    .updateTable('post_series')
    .set({ state: 'ended', state_reason: reason, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', env.workspaceId)
    .where('id', '=', row.id)
    .execute();
  await auditSeriesSystem(trx, {
    workspaceId: env.workspaceId,
    seriesId: row.id,
    action: 'series.ended',
    reason,
  });
  return 'ended' as const;
}

function endReason(row: SeriesRow, position: RulePosition): EndReason {
  const { count, until } = ruleSeriesOf(row).rule;
  if (count !== undefined && position.index >= count) return 'count_reached';
  return until === undefined ? null : 'until_passed';
}

// After downtime the instants already past are skipped rather than created as missed drafts.
function nextFuture(turn: Turn): { position: RulePosition; next: Temporal.PlainDateTime | null } {
  const { row, env } = turn;
  const series = ruleSeriesOf(row);
  const start = occurrenceAt(series, row.occurrences) ?? series.dtstart;
  let position: RulePosition = { index: row.occurrences, local: start };
  let next = nextOccurrence(series, position);
  while (
    next !== null &&
    Temporal.Instant.compare(resolveLocal(next, row.timezone).at, env.now) <= 0
  ) {
    position = { index: position.index + 1, local: next };
    next = nextOccurrence(series, position);
  }
  return { position, next };
}

async function advancePast(trx: TenantDb, turn: Turn): Promise<StepOutcome> {
  const { row, env } = turn;
  const { position, next } = nextFuture(turn);
  if (turn.latest.publish_summary === 'in_review') {
    await voidMissedRequest(trx, { workspaceId: env.workspaceId, postId: turn.latest.id });
  }
  if (next === null) return await end(trx, env, row, endReason(row, position));
  await clonePost(
    trx,
    { providers: env.providers, acting: turn.acting },
    {
      workspaceId: env.workspaceId,
      sourceId: turn.latest.id,
      origin: 'recurrence',
      owner: row,
      at: { local: next, timezone: row.timezone },
      seriesId: row.id,
    },
  );
  await trx
    .updateTable('post_series')
    .set({ occurrences: position.index + 1, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', env.workspaceId)
    .where('id', '=', row.id)
    .execute();
  return 'cloned';
}

function intendedSchedule(latest: Occurrence): LocalAt | null {
  const scheduleLocal = plainLocal(latest.schedule_local);
  const scheduleTz = latest.schedule_tz;
  return scheduleLocal === null || scheduleTz === null ? null : { scheduleLocal, scheduleTz };
}

// Someone can add a channel that forbids repeats to an occurrence after the series started; the 4xx pauses it.
async function settleDraft(trx: TenantDb, turn: Turn): Promise<StepOutcome> {
  const at = intendedSchedule(turn.latest);
  if (turn.latest.publish_summary !== 'draft' || at === null) return 'idle';
  return await takeTurn(trx, turn, at, 'repeat');
}

export async function stepSeries(
  trx: TenantDb,
  env: StepEnv,
  row: SeriesRow,
): Promise<StepOutcome> {
  const { workspaceId, now } = env;
  const found = await latestOccurrence(trx, workspaceId, row.id);
  if (found === undefined) return await end(trx, env, row, 'occurrences_deleted');
  const acting = await ownerActing(trx, workspaceId, row, now);
  const opened = await openTurn(trx, env, acting, found.id);
  const latest = await latestOccurrence(trx, workspaceId, row.id);
  if (latest?.id !== found.id) return 'idle';
  const turn: Turn = { ...opened, row, latest };
  const at = await occurrenceInstant(trx, workspaceId, row, latest);
  if (at !== null && Temporal.Instant.compare(at, now) <= 0) return await advancePast(trx, turn);
  return await settleDraft(trx, turn);
}
