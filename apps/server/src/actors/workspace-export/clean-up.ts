import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { workspaceExportJobKey } from '../../infrastructure/jobs/workspace-jobs.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import type { ExportFile, ExportFiles } from './files.ts';
import { type ExportRef, KEEP_ROW_DAYS, lockExport, markExpired } from './store.ts';

const SYSTEM: Actor = { kind: 'system' };
const WALK = { task: CRON_TASKS.workspaceExportCleanup, closed: 'visit' } as const;
const JOB_KEY_PREFIX = workspaceExportJobKey('');

export interface CleanUpDeps {
  readonly db: Database;
  readonly logger: Logger;
  readonly exportFiles: ExportFiles;
}

type Files = Map<string, ExportFile[]>;

// A job on its last try still counts while something holds it, since attempts rises when it starts.
async function failLost(trx: TenantDb, workspaceId: string): Promise<number> {
  const { numUpdatedRows } = await trx
    .updateTable('workspace_exports')
    .set({ state: 'failed', error_code: 'timed_out', finished_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('state', 'in', ['queued', 'running'])
    .where(
      sql<boolean>`not exists (
        select 1 from graphile_worker.jobs j
         where j.key = ${JOB_KEY_PREFIX} || workspace_exports.id::text
           and (j.attempts < j.max_attempts or j.locked_at is not null))`,
    )
    .executeTakeFirstOrThrow();
  return Number(numUpdatedRows);
}

async function expireOne(deps: CleanUpDeps, ref: ExportRef): Promise<boolean> {
  return await deps.db.withTenant(ref.workspaceId, SYSTEM, async (trx) => {
    const row = await lockExport(trx, ref);
    if (row?.state !== 'ready' || !row.over) return false;
    await deps.exportFiles.remove({ exportId: ref.id, runId: null });
    await markExpired(trx, ref);
    return true;
  });
}

async function removeStrays(deps: CleanUpDeps, ref: ExportRef, files: readonly ExportFile[]) {
  return await deps.db.withTenant(ref.workspaceId, SYSTEM, async (trx) => {
    const row = await lockExport(trx, ref);
    let removed = 0;
    for (const file of files) {
      const kept =
        file.runId === null
          ? row?.state === 'ready'
          : row?.state === 'running' && row.run_id === file.runId;
      if (kept) continue;
      await deps.exportFiles.remove(file);
      removed++;
    }
    return removed;
  });
}

async function forgetOldRows(trx: TenantDb, workspaceId: string): Promise<void> {
  await trx
    .deleteFrom('workspace_exports')
    .where('workspace_id', '=', workspaceId)
    .where('state', 'in', ['failed', 'expired'])
    .where('created_at', '<', sql<Date>`now() - make_interval(days => ${KEEP_ROW_DAYS})`)
    .execute();
}

function byExport(files: readonly ExportFile[]): Files {
  const grouped: Files = new Map();
  for (const file of files) {
    grouped.set(file.exportId, [...(grouped.get(file.exportId) ?? []), file]);
  }
  return grouped;
}

// The files are listed before any row is read: a file is always younger than its row, so one whose
// row turns up nowhere has none.
export async function cleanUpExports(deps: CleanUpDeps): Promise<string> {
  const files = byExport(await deps.exportFiles.list());
  const counts = { expired: 0, lost: 0, strays: 0, failed: 0 };
  const visit = async (workspaceId: string): Promise<void> => {
    const rows = await deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
      counts.lost += await failLost(trx, workspaceId);
      return await trx
        .selectFrom('workspace_exports')
        .select(['id', 'state'])
        .where('workspace_id', '=', workspaceId)
        .execute();
    });
    for (const { id, state } of rows) {
      const ref = { workspaceId, id };
      const listed = files.get(id) ?? [];
      const expired = state === 'ready' && (await expireOne(deps, ref));
      if (expired) counts.expired++;
      const others = expired ? listed.filter(({ runId }) => runId !== null) : listed;
      counts.strays += await removeStrays(deps, ref, others);
      files.delete(id);
    }
    await deps.db.withTenant(workspaceId, SYSTEM, (trx) => forgetOldRows(trx, workspaceId));
  };
  // A failed workspace throws here, so its files are never taken for files without a row.
  await sweepCron(deps, WALK, counts, visit);
  for (const file of [...files.values()].flat()) {
    await deps.exportFiles.remove(file);
    counts.strays++;
  }
  return JSON.stringify(counts);
}
