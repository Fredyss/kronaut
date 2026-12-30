import { randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import * as z from 'zod';
import { lockExports } from '../../infrastructure/exports/outdate.ts';
import { enqueueWorkspaceNotice } from '../../infrastructure/jobs/workspace-jobs.ts';
import { createArchive } from './archive.ts';
import { type ContentDeps, storedBytes, writeContent } from './content.ts';
import type { ExportFiles } from './files.ts';
import {
  type ExportError,
  type ExportRef,
  expireOlder,
  failExport,
  KEEP_FILE_DAYS,
  lockExport,
} from './store.ts';

const SYSTEM: Actor = { kind: 'system' };
const SPARE_BYTES = 1024 ** 3;
const RUN_LIMIT_MS = 3 * 60 * 60 * 1000;

const PayloadSchema = z.object({ workspaceId: z.uuid(), id: z.uuid() });

export interface ExportDeps extends ContentDeps {
  readonly files: ExportFiles;
  readonly logger: Logger;
  readonly limitMs?: number;
}

export type ExportOutcome = 'ready' | 'failed' | 'skipped' | 'replaced';

interface Attempt {
  readonly final: boolean;
  readonly shutdown?: AbortSignal | undefined;
}

class NoSpace extends Error {
  constructor() {
    super('too little free disk space for the export');
    this.name = 'NoSpace';
  }
}

const DISK_FULL: ReadonlySet<unknown> = new Set(['ENOSPC', 'EDQUOT']);

function isDiskFull(error: unknown): boolean {
  return error instanceof Error && 'code' in error && DISK_FULL.has(error.code);
}

async function start(deps: ExportDeps, ref: ExportRef, runId: string): Promise<boolean> {
  return await deps.db.withTenant(ref.workspaceId, SYSTEM, async (trx) => {
    const { numUpdatedRows } = await trx
      .updateTable('workspace_exports')
      .set({
        state: 'running',
        run_id: runId,
        outdated: false,
        started_at: sql<Date>`coalesce(started_at, now())`,
      })
      .where('workspace_id', '=', ref.workspaceId)
      .where('id', '=', ref.id)
      .where('state', 'in', ['queued', 'running'])
      .executeTakeFirstOrThrow();
    return numUpdatedRows > 0n;
  });
}

// Under the row lock and only by the current run, so a run that was replaced never takes the part file of the newer one.
async function removeOlderParts({ db, files }: ExportDeps, ref: ExportRef, runId: string) {
  const listed = await files.list();
  await db.withTenant(ref.workspaceId, SYSTEM, async (trx) => {
    if ((await lockExport(trx, ref))?.run_id !== runId) return;
    for (const file of listed) {
      if (file.exportId === ref.id && file.runId !== null && file.runId !== runId) {
        await files.remove(file);
      }
    }
  });
}

async function write(deps: ExportDeps, ref: ExportRef, runId: string, signal: AbortSignal) {
  const { files } = deps;
  await files.prepare();
  await removeOlderParts(deps, ref, runId);
  const needed = (await storedBytes(deps.db, ref.workspaceId)) + SPARE_BYTES;
  if ((await files.freeBytes()) < needed) throw new NoSpace();
  const archive = createArchive(files.partPath(ref.id, runId), signal);
  try {
    await writeContent(deps, ref.workspaceId, archive);
    return await archive.finish();
  } catch (error) {
    await archive.abandon();
    throw error;
  }
}

async function tellOwners(trx: TenantDb, { workspaceId, id }: ExportRef): Promise<void> {
  const owners = await trx
    .selectFrom('memberships')
    .select('user_id')
    .where('workspace_id', '=', workspaceId)
    .where('role', '=', 'owner')
    .execute();
  for (const { user_id } of owners) {
    await enqueueWorkspaceNotice(trx, {
      workspaceId,
      userId: user_id,
      notice: 'export_ready',
      exportId: id,
    });
  }
}

// The row stays locked until the file has its final name, so the cleanup never sees one without the other.
async function finish(
  deps: ExportDeps,
  ref: ExportRef,
  runId: string,
  bytes: number,
): Promise<readonly string[] | null> {
  return await deps.db.withTenant(ref.workspaceId, SYSTEM, async (trx) => {
    await lockExports(trx, ref.workspaceId);
    const updated = await trx
      .updateTable('workspace_exports')
      .set({
        state: 'ready',
        bytes: String(bytes),
        finished_at: sql<Date>`clock_timestamp()`,
        expires_at: sql<Date>`clock_timestamp() + make_interval(days => ${KEEP_FILE_DAYS})`,
      })
      .where('workspace_id', '=', ref.workspaceId)
      .where('id', '=', ref.id)
      .where('state', '=', 'running')
      .where('run_id', '=', runId)
      .returning('outdated')
      .executeTakeFirst();
    if (updated === undefined) return null;
    if (updated.outdated) throw new Error('data was wiped or erased while the export was made');
    await deps.files.finish(ref.id, runId);
    const older = await expireOlder(trx, ref);
    await tellOwners(trx, ref);
    return older;
  });
}

// Only after the commit: a rollback would bring an older export back as ready, but not its file.
async function removeOlderFiles(files: ExportFiles, older: readonly string[], logger: Logger) {
  try {
    for (const exportId of older) await files.remove({ exportId, runId: null });
  } catch (err) {
    logger.warn({ err }, 'the hourly cleanup has to delete an older export');
  }
}

export async function runExport(
  deps: ExportDeps,
  ref: ExportRef,
  { final, shutdown }: Attempt,
): Promise<ExportOutcome> {
  const { files } = deps;
  const logger = deps.logger.child({ workspaceId: ref.workspaceId, exportId: ref.id });
  const runId = randomUUID();
  if (!(await start(deps, ref, runId))) {
    logger.warn('no open workspace export for this job');
    return 'skipped';
  }
  const limit = AbortSignal.timeout(deps.limitMs ?? RUN_LIMIT_MS);
  const signal = shutdown === undefined ? limit : AbortSignal.any([limit, shutdown]);
  const errorOf = (error: unknown): ExportError => {
    if (limit.aborted) return 'timed_out';
    return error instanceof NoSpace || isDiskFull(error) ? 'no_space' : 'internal';
  };
  try {
    const bytes = await write(deps, ref, runId, signal);
    const older = await finish(deps, ref, runId, bytes);
    if (older !== null) {
      await removeOlderFiles(files, older, logger);
      logger.info({ bytes }, 'made a workspace export');
      return 'ready';
    }
    await files.remove({ exportId: ref.id, runId });
    return 'replaced';
  } catch (err) {
    await files.remove({ exportId: ref.id, runId });
    const error = errorOf(err);
    if (error === 'internal' && !final) throw err;
    const failed = await failExport(deps.db, ref, runId, error);
    if (!failed) return 'replaced';
    logger.error({ err, error }, 'a workspace export failed');
    return 'failed';
  }
}

export function workspaceExportTask(deps: ExportDeps): Task {
  return async (payload, helpers) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('workspace export job payload is invalid');
      return;
    }
    const { job, abortSignal } = helpers;
    const final = job.attempts >= job.max_attempts;
    await runExport(deps, parsed.data, { final, shutdown: abortSignal });
  };
}
