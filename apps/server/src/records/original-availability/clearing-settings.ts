import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../base/http/errors.ts';
import { prolongWaits, restartWaits } from './wait.ts';

export interface ClearingSettings {
  // Null while clearing is off.
  readonly clear_after_days: number | null;
  // Set while clearing waits for a person after a restore.
  readonly paused_at: Date | null;
}

const HOUR_SECONDS = 3600;

function settingsOf(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('workspace_media_settings')
    .select(['clear_after_days', 'paused_at'])
    .where('workspace_id', '=', workspaceId);
}

export async function readSettings(
  trx: TenantDb,
  workspaceId: string,
): Promise<ClearingSettings | undefined> {
  return await settingsOf(trx, workspaceId).executeTakeFirst();
}

// The row that orders a clearing against whatever can stop it: a change of the setting and the request of an export.
// It comes after the workspace's row and before the posts. Undefined for a workspace that never turned clearing on.
export async function lockSettings(
  trx: TenantDb,
  workspaceId: string,
  mode: 'share' | 'change',
): Promise<ClearingSettings | undefined> {
  const row = settingsOf(trx, workspaceId);
  return await (mode === 'share' ? row.forShare() : row.forUpdate()).executeTakeFirst();
}

const settingsRow = (trx: TenantDb, workspaceId: string) =>
  trx.updateTable('workspace_media_settings').where('workspace_id', '=', workspaceId);

// False when nothing changed. Turning clearing on starts every wait again, and any change holds it back for 24 hours.
// Refused when the days aren't the expected ones any more: whoever asks has decided on something else.
export async function changeDays(
  trx: TenantDb,
  workspaceId: string,
  days: number | null,
  expected?: number | null,
): Promise<boolean> {
  await trx
    .insertInto('workspace_media_settings')
    .values({ workspace_id: workspaceId })
    .onConflict((oc) => oc.doNothing())
    .execute();
  const before = await lockSettings(trx, workspaceId, 'change');
  if (before === undefined) throw new Error('the clearing settings lost their row');
  if (before.clear_after_days === days) return false;
  if (expected !== undefined && before.clear_after_days !== expected) {
    throw new HttpError('version_conflict', 'The setting was changed by someone else.');
  }
  if (before.clear_after_days === null) await restartWaits(trx, workspaceId);
  await settingsRow(trx, workspaceId)
    .set({ clear_after_days: days, changed_at: sql<Date>`now()` })
    .$if(days === null, (qb) => qb.set({ paused_at: null }))
    .execute();
  return true;
}

// Lets clearing go on after a restore, with every wait from the start. False when nothing waited for it.
export async function confirmClearing(trx: TenantDb, workspaceId: string): Promise<boolean> {
  const before = await lockSettings(trx, workspaceId, 'change');
  if (before === undefined || before.paused_at === null) return false;
  await restartWaits(trx, workspaceId);
  await settingsRow(trx, workspaceId).set({ paused_at: null }).execute();
  return true;
}

export function isClearing(settings: ClearingSettings | undefined): boolean {
  return (
    settings !== undefined && settings.clear_after_days !== null && settings.paused_at === null
  );
}

// Stores that the task was here. Time in which it could not come doesn't count for anyone's wait, apart from 2 hours at
// most: nobody could download or keep a video meanwhile, or correct a wrong number of days. Under the lock on the row.
export async function recordVisit(trx: TenantDb, workspaceId: string): Promise<void> {
  const row = await trx
    .selectFrom('workspace_media_settings')
    .select(sql<number>`extract(epoch from now() - visited_at)::float8`.as('away'))
    .where('workspace_id', '=', workspaceId)
    .executeTakeFirstOrThrow();
  const missed = row.away > 2 * HOUR_SECONDS;
  const lost = sql`make_interval(secs => ${row.away - HOUR_SECONDS})`;
  if (missed) await prolongWaits(trx, workspaceId, lost);
  await settingsRow(trx, workspaceId)
    .set({ visited_at: sql<Date>`now()` })
    .$if(missed, (qb) => qb.set({ changed_at: sql<Date>`least(now(), changed_at + ${lost})` }))
    .execute();
}

// When the video of a row of media_assets that waits is cleared at the earliest; null when it isn't.
export function clearsOn(since: ReturnType<typeof sql>) {
  return sql<Date | null>`(
    select greatest(${since} + make_interval(hours => 24 * s.clear_after_days),
                    s.changed_at + interval '24 hours')
      from workspace_media_settings s
     where s.workspace_id = app_workspace_id() and s.clear_after_days is not null
       and s.paused_at is null and ${since} is not null)`;
}

// Up to when a wait can be over. A clock that jumps ahead after the task came ends none: the next visit sees how long
// nobody looked.
export const WAITS_END = sql`(
  select least(now(), visited_at + interval '2 hours')
    from workspace_media_settings where workspace_id = app_workspace_id())`;
