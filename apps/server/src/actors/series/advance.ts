import { encodePublicId } from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { HttpError } from '../../base/http/errors.ts';
import { lockOpen } from '../../base/workspaces/open.ts';
import { actAs, OwnerLost, ownerWaits } from '../../flow/posts/owner/owner.ts';
import { type JobDeps, sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { type StepOutcome, stepSeries } from './step.ts';
import { auditSeriesSystem, type SeriesRow, seriesRows } from './store.ts';

const TASK = 'series_advance';
const SYSTEM: Actor = { kind: 'system' };

export type AdvanceDeps = JobDeps;

type Counts = Record<StepOutcome | 'checked' | 'paused' | 'failed', number>;

interface Run {
  readonly deps: AdvanceDeps;
  readonly now: Temporal.Instant;
  readonly counts: Counts;
}

function lockNext(trx: TenantDb, workspaceId: string, after: string | null) {
  return seriesRows(trx, workspaceId)
    .where('state', '=', 'active')
    .where(sql<boolean>`not ${ownerWaits('post_series')}`)
    .$if(after !== null, (qb) => qb.where('id', '>', after as string))
    .orderBy('id')
    .limit(1)
    .forUpdate()
    .skipLocked()
    .executeTakeFirst();
}

type PauseReason = 'owner_lost' | 'advance_failed';

// A client error repeats on every tick until someone changes the occurrence, so retrying only fails the run again.
function pauseReason(err: unknown): PauseReason | null {
  if (err instanceof OwnerLost) return 'owner_lost';
  if (err instanceof HttpError && err.status >= 400 && err.status < 500) return 'advance_failed';
  return null;
}

function errorCode(err: unknown): string {
  if (err instanceof OwnerLost) return 'owner_lost';
  return err instanceof HttpError ? err.code : 'error';
}

async function pause(trx: TenantDb, workspaceId: string, row: SeriesRow, err: unknown) {
  const reason = pauseReason(err);
  if (reason === null) return false;
  await trx
    .updateTable('post_series')
    .set({ state: 'paused', state_reason: reason, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', row.id)
    .execute();
  await auditSeriesSystem(trx, {
    workspaceId,
    seriesId: row.id,
    action: 'series.paused',
    reason,
    errorCode: errorCode(err),
  });
  return true;
}

// The savepoint undoes only the step. The series' row stays locked, so nobody changes it before it is paused.
async function advanceIsolated(
  trx: TenantDb,
  workspaceId: string,
  row: SeriesRow,
  run: Run,
): Promise<void> {
  await sql`savepoint series_row`.execute(trx);
  try {
    const env = { providers: run.deps.providers, now: run.now, workspaceId };
    run.counts[await stepSeries(trx, env, row)]++;
    await sql`release savepoint series_row`.execute(trx);
    await actAs(trx, SYSTEM);
  } catch (err) {
    await sql`rollback to savepoint series_row`.execute(trx);
    await actAs(trx, SYSTEM);
    const series = encodePublicId('series', row.id);
    const log = { task: TASK, series, code: errorCode(err) };
    if (await pause(trx, workspaceId, row, err)) {
      run.counts.paused++;
      run.deps.logger.warn(log, 'a series was paused');
    } else {
      run.counts.failed++;
      run.deps.logger.error(log, 'a series could not advance');
    }
  }
}

// One series in each transaction. An occurrence takes its videos in the order of their ids, but a second one in the
// same transaction could take a lower id after a higher one, and then it and a person's request would wait for each other.
async function advanceWorkspace(run: Run, workspaceId: string): Promise<void> {
  let after: string | null = null;
  do {
    const cursor: string | null = after;
    after = await run.deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
      if (!(await lockOpen(trx, workspaceId))) return null;
      const row = await lockNext(trx, workspaceId, cursor);
      if (row === undefined) return null;
      await advanceIsolated(trx, workspaceId, row, run);
      run.counts.checked++;
      return row.id;
    });
  } while (after !== null);
}

export async function advanceSeries(deps: AdvanceDeps): Promise<string> {
  const counts: Counts = {
    checked: 0,
    idle: 0,
    cloned: 0,
    requested: 0,
    scheduled: 0,
    ended: 0,
    paused: 0,
    failed: 0,
  };
  const run: Run = { deps, now: deps.now(), counts };
  return await sweepCron(deps, { task: TASK, closed: 'skip' }, counts, (workspaceId) =>
    advanceWorkspace(run, workspaceId),
  );
}
