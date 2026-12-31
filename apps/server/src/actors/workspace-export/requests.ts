import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { iso } from '../../base/http/time.ts';
import { lockOpen } from '../../base/workspaces/open.ts';
import { lockExports } from '../../infrastructure/exports/outdate.ts';
import { enqueueWorkspaceExport } from '../../infrastructure/jobs/workspace-jobs.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import { lockSettings } from '../../records/original-availability/clearing-settings.ts';
import { type ExportError, type ExportState, KEEP_ROW_DAYS, recordExport } from './store.ts';

export const EXPORTS_PER_DAY = 10;
const DAY_SECONDS = 86_400;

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
  // Before it lists the files: a clearing that came first shows in the list, and none begins until the export has ended.
  await lockSettings(trx, workspaceId, 'change');
  await lockExports(trx, workspaceId);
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
