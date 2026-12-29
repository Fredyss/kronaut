import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ExportFiles } from './files.ts';

export const KEEP_FILE_DAYS = 3;
export const KEEP_ROW_DAYS = 30;
export const EXPORT_STATES = ['queued', 'running', 'ready', 'failed', 'expired'] as const;
export const EXPORT_ERRORS = ['internal', 'no_space', 'timed_out'] as const;
export type ExportState = (typeof EXPORT_STATES)[number];
export type ExportError = (typeof EXPORT_ERRORS)[number];

const SYSTEM: Actor = { kind: 'system' };

export interface ExportRef {
  readonly workspaceId: string;
  readonly id: string;
}

type ExportAction =
  'workspace.export_requested' | 'workspace.export_downloaded' | 'workspace.export_deleted';

export async function recordExport(
  trx: TenantDb,
  ctx: RequestContext,
  { workspaceId, id }: ExportRef,
  action: ExportAction,
): Promise<void> {
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action,
    resourceKind: 'workspace_export',
    resourceId: id,
    args: {},
  });
}

export async function lockExport(trx: TenantDb, { workspaceId, id }: ExportRef) {
  return await trx
    .selectFrom('workspace_exports')
    .select(['state', 'run_id'])
    .select(sql<boolean>`coalesce(expires_at <= now(), false)`.as('over'))
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .forUpdate()
    .executeTakeFirst();
}

export async function markExpired(trx: TenantDb, { workspaceId, id }: ExportRef): Promise<void> {
  await trx
    .updateTable('workspace_exports')
    .set({ state: 'expired' })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .where('state', '=', 'ready')
    .execute();
}

// The file goes first: a row that still says ready without one answers 404 and expires then.
export async function removeExport(
  trx: TenantDb,
  ctx: RequestContext,
  files: ExportFiles,
  ref: ExportRef,
): Promise<void> {
  const row = await lockExport(trx, ref);
  if (row === undefined) throw new HttpError('not_found', 'Export not found.');
  if (row.state === 'queued' || row.state === 'running') {
    throw new HttpError('conflict', 'The export is still being made.');
  }
  if (row.state !== 'ready') return;
  await files.remove({ exportId: ref.id, runId: null });
  await markExpired(trx, ref);
  await recordExport(trx, ctx, ref, 'workspace.export_deleted');
}

// Only the newest file stays, so a workspace never takes more than two files' worth of disk.
export async function expireOlder(
  trx: TenantDb,
  files: ExportFiles,
  { workspaceId, id }: ExportRef,
): Promise<void> {
  const older = await trx
    .selectFrom('workspace_exports')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '<>', id)
    .where('state', '=', 'ready')
    .orderBy('id')
    .forUpdate()
    .execute();
  for (const row of older) {
    await files.remove({ exportId: row.id, runId: null });
    await markExpired(trx, { workspaceId, id: row.id });
  }
}

export async function failExport(
  db: Database,
  { workspaceId, id }: ExportRef,
  runId: string,
  error: ExportError,
): Promise<boolean> {
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const { numUpdatedRows } = await trx
      .updateTable('workspace_exports')
      .set({ state: 'failed', error_code: error, finished_at: sql<Date>`now()` })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', id)
      .where('state', '=', 'running')
      .where('run_id', '=', runId)
      .executeTakeFirstOrThrow();
    return numUpdatedRows > 0n;
  });
}
