import { randomUUID } from 'node:crypto';
import { resolveLocal, toDate } from '@kronaut/core';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { WORKER, workerActor, writeDestinationAudit } from '../../../access/audit/write.ts';
import { enqueuePublish } from '../../../infrastructure/jobs/destination-jobs.ts';

const TASK = 'tz_recompute';
const WORKSPACE_PAGE = 1000;
const BATCH = 1000;
const SYSTEM: Actor = { kind: 'system' };

interface Counts {
  checked: number;
  moved: number;
  failed: number;
}

interface Run {
  readonly db: Database;
  readonly logger: Logger;
  readonly tzdb: string;
  readonly counts: Counts;
}

interface Batch extends Run {
  readonly onHold: boolean;
}

function instant(date: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime());
}

async function restoreOnHold(trx: TenantDb): Promise<boolean> {
  const state = await trx
    .selectFrom('instance_state')
    .select('singleton')
    .where('publishing_paused', '=', true)
    .where('paused_reason', 'in', ['restore_quarantine', 'instance_id_mismatch'])
    .executeTakeFirst();
  return state !== undefined;
}

function lockStale(trx: TenantDb, workspaceId: string, tzdb: string, after: string | null) {
  return trx
    .selectFrom('post_destinations')
    .select(['id', 'version', 'scheduled_local', 'scheduled_tz', 'scheduled_at', 'deadline_at'])
    .select(['post_id', 'social_account_id', 'frozen_post_version'])
    .select(sql<boolean>`run_at <= now() + interval '1 day'`.as('within_a_day'))
    .where('workspace_id', '=', workspaceId)
    .where('state', '=', 'scheduled')
    .where('published_at', 'is', null)
    .where('scheduled_local', 'is not', null)
    .where('scheduled_tz', 'is not', null)
    .where(sql<boolean>`tzdb_version is distinct from ${tzdb}`)
    .where('lease_until', 'is', null)
    .where('claimed_attempt_id', 'is', null)
    .where(sql<boolean>`not restore_in_doubt(restore_held, state, run_at)`)
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom('publish_attempts as a')
            .select(sql`1`.as('one'))
            .whereRef('a.workspace_id', '=', 'post_destinations.workspace_id')
            .whereRef('a.destination_id', '=', 'post_destinations.id')
            .where('a.finished_at', 'is', null),
        ),
      ),
    )
    .$if(after !== null, (qb) => qb.where('id', '>', after as string))
    .orderBy('id')
    .limit(BATCH)
    .forUpdate()
    .skipLocked()
    .execute();
}

type StaleRow = Awaited<ReturnType<typeof lockStale>>[number];

async function auditMove(
  trx: TenantDb,
  workspaceId: string,
  row: StaleRow,
  args: { readonly from: string; readonly to: string; readonly tzdb_version: string },
): Promise<void> {
  await writeDestinationAudit(trx, {
    ctx: WORKER,
    actor: await workerActor(trx, workspaceId, SYSTEM),
    post: { workspaceId, postId: row.post_id },
    row,
    action: 'destination.time_recomputed',
    postVersion: row.frozen_post_version,
    errorCode: null,
    correlationId: randomUUID(),
    args,
  });
}

async function recomputeRow(
  trx: TenantDb,
  workspaceId: string,
  row: StaleRow,
  { tzdb, onHold }: Pick<Batch, 'tzdb' | 'onHold'>,
): Promise<boolean> {
  const { scheduled_local: local, scheduled_tz: tz, scheduled_at: at, deadline_at: deadline } = row;
  if (local === null || tz === null || at === null || deadline === null) {
    throw new Error(`scheduled destination ${row.id} has no schedule`);
  }
  const schedule = resolveLocal(Temporal.PlainDateTime.from(local.replace(' ', 'T')), tz);
  const update = trx
    .updateTable('post_destinations')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', row.id);
  const old = instant(at);
  if (Temporal.Instant.compare(schedule.at, old) === 0) {
    await update.set({ tzdb_version: tzdb }).execute();
    return false;
  }
  // Zone rules move a time by a day at most, so this one may have gone out at the other time after the backup was made.
  // Making it due leaves it to the restore hold, like everything else a backup can't vouch for.
  if (onHold && row.within_a_day) {
    await update.set({ version: row.version + 1, run_at: sql<Date>`now()` }).execute();
    return false;
  }
  const delta = old.until(schedule.at);
  await update
    .set({
      version: row.version + 1,
      scheduled_at: toDate(schedule.at),
      run_at: toDate(schedule.at),
      deadline_at: toDate(instant(deadline).add(delta)),
      tz_resolution: schedule.resolution,
      tzdb_version: tzdb,
    })
    .execute();
  await auditMove(trx, workspaceId, row, {
    from: old.toString(),
    to: schedule.at.toString(),
    tzdb_version: tzdb,
  });
  await enqueuePublish(trx, { workspaceId, id: row.id }, schedule.at);
  return true;
}

// One row the new tzdata cannot resolve must not roll back, and so block, the rest of its batch.
async function recomputeIsolated(
  trx: TenantDb,
  workspaceId: string,
  row: StaleRow,
  run: Batch,
): Promise<void> {
  await sql`savepoint tz_row`.execute(trx);
  try {
    if (await recomputeRow(trx, workspaceId, row, run)) run.counts.moved++;
    await sql`release savepoint tz_row`.execute(trx);
  } catch (err) {
    await sql`rollback to savepoint tz_row`.execute(trx);
    run.counts.failed++;
    run.logger.error(
      { err, task: TASK, workspaceId, destinationId: row.id },
      'tz recompute failed for a destination',
    );
  }
}

async function recomputeWorkspace(run: Run, workspaceId: string): Promise<void> {
  let after: string | null = null;
  for (;;) {
    const cursor = after;
    const rows = await run.db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const stale = await lockStale(trx, workspaceId, run.tzdb, cursor);
      const batch = { ...run, onHold: await restoreOnHold(trx) };
      for (const row of stale) await recomputeIsolated(trx, workspaceId, row, batch);
      return stale;
    });
    run.counts.checked += rows.length;
    after = rows.at(-1)?.id ?? null;
    if (rows.length < BATCH) return;
  }
}

export async function recomputeTimes(
  db: Database,
  logger: Logger,
  tzdb: string | undefined = process.versions.tz,
): Promise<string> {
  if (tzdb === undefined) return 'skipped';
  const counts: Counts = { checked: 0, moved: 0, failed: 0 };
  const run: Run = { db, logger, tzdb, counts };
  let after: string | null = null;
  for (;;) {
    const page = await db.sweeps.workspaces(after, WORKSPACE_PAGE);
    for (const workspaceId of page) {
      try {
        await recomputeWorkspace(run, workspaceId);
      } catch (err) {
        counts.failed++;
        logger.error({ err, task: TASK, workspaceId }, 'tz recompute failed for a workspace');
      }
    }
    after = page.at(-1) ?? null;
    if (page.length < WORKSPACE_PAGE) break;
  }
  if (counts.moved > 0) {
    logger.warn({ task: TASK, moved: counts.moved, tzdb }, 'tzdata update moved scheduled posts');
  }
  const detail = `tzdb ${tzdb}: checked ${counts.checked}, moved ${counts.moved}`;
  if (counts.failed > 0) throw new Error(`${detail}, failed ${counts.failed}`);
  return detail;
}
