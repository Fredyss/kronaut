import { encodePublicId } from '@kronaut/core';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { iso } from '../../base/http/time.ts';
import { lockOpen } from '../../base/workspaces/open.ts';
import { enqueueWorkspaceExport } from '../../infrastructure/jobs/workspace-jobs.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import type { ExportFiles } from './files.ts';

export const KEEP_FILE_DAYS = 3;
export const KEEP_ROW_DAYS = 30;
export const EXPORTS_PER_DAY = 10;
const DAY_SECONDS = 86_400;
export const EXPORT_STATES = ['queued', 'running', 'ready', 'failed', 'expired'] as const;
export const EXPORT_ERRORS = ['internal', 'no_space', 'timed_out'] as const;
type ExportState = (typeof EXPORT_STATES)[number];
export type ExportError = (typeof EXPORT_ERRORS)[number];

const SYSTEM: Actor = { kind: 'system' };

export interface ExportRef {
  readonly workspaceId: string;
  readonly id: string;
}

const DTO_COLUMNS = [
  'id',
  'error_code',
  'bytes',
  'created_at',
  'finished_at',
  'expires_at',
] as const;

// The hourly cleanup is late by up to an hour, so a file past its end already counts as expired.
const currentState: RawBuilder<ExportState> = sql`
  case when state = 'ready' and expires_at <= now() then 'expired' else state end`;

function requestedBy() {
  return sql<string | null>`(
    select coalesce(p.display_name, p.email) from workspace_member_profiles() p
     where p.user_id = requested_by_user_id)`;
}

function selectDto(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('workspace_exports')
    .select(DTO_COLUMNS)
    .select([currentState.as('state'), requestedBy().as('requested_by')])
    .where('workspace_id', '=', workspaceId);
}

type ExportRow = Awaited<ReturnType<ReturnType<typeof selectDto>['executeTakeFirstOrThrow']>>;

function exportDto(row: ExportRow) {
  return {
    id: encodePublicId('workspaceExport', row.id),
    state: row.state,
    error: row.error_code as ExportError | null,
    bytes: row.bytes === null ? null : Number(row.bytes),
    requestedBy: row.requested_by,
    createdAt: row.created_at.toISOString(),
    finishedAt: iso(row.finished_at),
    expiresAt: iso(row.expires_at),
  };
}

export async function listExports(trx: TenantDb, workspaceId: string) {
  const rows = await selectDto(trx, workspaceId)
    .where('created_at', '>', sql<Date>`now() - make_interval(days => ${KEEP_ROW_DAYS})`)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .execute();
  return rows.map(exportDto);
}

export async function requestExport(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  userId: string,
) {
  if (!(await lockOpen(trx, workspaceId))) {
    throw new HttpError('not_found', 'Workspace not found.');
  }
  const row = await trx
    .insertInto('workspace_exports')
    .values({ workspace_id: workspaceId, requested_by_user_id: userId })
    .onConflict((oc) => oc.doNothing())
    .returning('id')
    .executeTakeFirst();
  if (row === undefined) throw new HttpError('conflict', 'An export is already being made.');
  const allowed = await takeWindowQuota(trx, {
    key: `endpoint:workspace_export:${workspaceId}`,
    capacity: EXPORTS_PER_DAY,
    windowSeconds: DAY_SECONDS,
  });
  if (!allowed) throw new HttpError('rate_limited', 'Too many exports today. Try again tomorrow.');
  await enqueueWorkspaceExport(trx, { workspaceId, id: row.id });
  await recordExport(trx, ctx, { workspaceId, id: row.id }, 'workspace.export_requested');
  return exportDto(
    await selectDto(trx, workspaceId).where('id', '=', row.id).executeTakeFirstOrThrow(),
  );
}

type ExportAction =
  | 'workspace.export_requested'
  | 'workspace.export_downloaded'
  | 'workspace.export_deleted';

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
