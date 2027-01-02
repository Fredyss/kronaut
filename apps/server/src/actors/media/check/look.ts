import type { Actor, Database, TenantDb } from '@kronaut/db';
import { isDiskFull } from '@kronaut/media';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import * as z from 'zod';
import { lockKept } from '../../../base/workspaces/open.ts';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import type { MediaCheckPlace } from '../../../infrastructure/jobs/media-jobs.ts';
import { type ListedFile, stillExpected } from '../../../records/original-availability/listing.ts';
import { checkFile } from '../../../records/original-availability/stored-files.ts';
import { type ClearedDeps, lookAtCleared } from './cleared.ts';
import { folderInPlace, MediaFolderWrong, visitStored } from './folder.ts';
import { isPaused } from './paused.ts';
import { remakeThumbnail, type ThumbnailDeps } from './thumbnail.ts';
import { type FileWalk, walkFiles, walkWorkspaces } from './walk.ts';

export interface LookDeps extends ClearedDeps, ThumbnailDeps {
  readonly db: Database;
  readonly logger: Logger;
}

export const PlaceSchema = z.union([
  z.enum(['start', 'weekly']),
  z.object({ workspaceId: z.uuid(), key: z.string() }),
]) satisfies z.ZodType<MediaCheckPlace>;

interface Look {
  readonly deps: LookDeps;
  readonly signal: AbortSignal;
  readonly counts: Record<'files' | 'damaged' | 'remade' | 'undone' | 'removed' | 'failed', number>;
  readonly reasons: Set<string>;
}

export interface LookResult {
  // Where the next run goes on, or null once everything that was due has been looked at.
  readonly next: MediaCheckPlace | null;
  readonly failed: boolean;
  readonly detail: string;
}

const SYSTEM: Actor = { kind: 'system' };

export const NO_ROOM = 'too little free disk space for a temporary file';

// Half a day less than a week, so that a look that ended a little later than it began doesn't wait for another day.
const LOOK_EVERY_HOURS = 156;

async function lookAt({ deps, signal, counts }: Look, file: ListedFile): Promise<void> {
  const { workspaceId, key } = file;
  if (file.kind === 'rejected') {
    if (!(await deps.db.withTenant(workspaceId, SYSTEM, isPaused))) await deps.staging.remove(key);
    return;
  }
  counts.files += 1;
  if (file.kind === 'cleared') {
    const outcome = await lookAtCleared(deps, file, signal);
    if (outcome === 'undone' || outcome === 'removed') counts[outcome] += 1;
    return;
  }
  if ((await checkFile(deps, file, signal)) === 'good') return;
  if (!(await deps.db.withTenant(workspaceId, SYSTEM, (trx) => stillExpected(trx, file)))) return;
  const { mediaId } = file;
  const remade =
    file.kind === 'thumbnail' &&
    mediaId !== null &&
    (await remakeThumbnail(deps, { workspaceId, mediaId, key }, signal));
  counts[remade ? 'remade' : 'damaged'] += 1;
}

// False when the time is over. A file that fails doesn't keep the others from their turn.
async function handled(look: Look, file: ListedFile): Promise<boolean> {
  const { deps, signal, counts, reasons } = look;
  if (signal.aborted) return false;
  try {
    await lookAt(look, file);
  } catch (err) {
    if (signal.aborted) return false;
    if (err instanceof MediaFolderWrong) throw err;
    const { workspaceId, kind, key } = file;
    deps.logger.error({ err, workspaceId, kind, key }, 'a stored file could not be looked at');
    if (isDiskFull(err)) reasons.add(NO_ROOM);
    counts.failed += 1;
  }
  return true;
}

function walkOf(look: Look, only: FileWalk['only']): FileWalk {
  const { deps } = look;
  return { deps, task: CRON_TASKS.mediaCheck, only, handled: (file) => handled(look, file) };
}

async function lookAtMarked(look: Look, from: MediaCheckPlace): Promise<MediaCheckPlace | null> {
  const start = typeof from === 'string' ? null : from;
  const { next, failed } = await walkWorkspaces(walkOf(look, 'marked'), start);
  look.counts.failed += failed;
  return next;
}

// Only ever changed, never added again: a restore deletes the row, and its next look starts from the first file.
async function keepPlace(
  { deps: { db } }: Look,
  workspaceId: string,
  place: { readonly next_key: string } | 'done',
): Promise<void> {
  const change = place === 'done' ? { checked_at: sql<Date>`now()`, next_key: null } : place;
  await db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx.updateTable('media_checks').set(change).where('workspace_id', '=', workspaceId).execute(),
  );
}

// Where the full look at a workspace starts, or null when the last one is less than a week old. Null too for one that
// was deleted since the workspaces were listed.
async function startOf(trx: TenantDb, workspaceId: string): Promise<string | null> {
  if (!(await lockKept(trx, workspaceId))) return null;
  await trx
    .insertInto('media_checks')
    .values({ workspace_id: workspaceId })
    .onConflict((oc) => oc.doNothing())
    .execute();
  const row = await trx
    .selectFrom('media_checks')
    .select('next_key')
    .select(
      sql<boolean>`next_key is not null or checked_at is null
        or checked_at < now() - make_interval(hours => ${LOOK_EVERY_HOURS})`.as('due'),
    )
    .where('workspace_id', '=', workspaceId)
    .executeTakeFirstOrThrow();
  return row.due ? (row.next_key ?? '') : null;
}

async function lookAtAll(look: Look): Promise<MediaCheckPlace | null> {
  let next: MediaCheckPlace | null = null;
  const visits = { task: CRON_TASKS.mediaCheck, closed: 'visit' } as const;
  const failed = await visitStored(look.deps, visits, async (workspaceId) => {
    const after = await look.deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      startOf(trx, workspaceId),
    );
    if (after === null) return undefined;
    const save = (key: string) => keepPlace(look, workspaceId, { next_key: key });
    const stopped = await walkFiles(walkOf(look, 'all'), { workspaceId, key: after }, save);
    if (stopped === null) {
      await keepPlace(look, workspaceId, 'done');
      return undefined;
    }
    if (stopped !== '') await save(stopped);
    next = 'weekly';
    return 'stop';
  });
  look.counts.failed += failed;
  return next;
}

// First every marked file, each day, and then all files of the workspaces whose last full look is a week old.
export async function lookAtFiles(
  deps: LookDeps,
  from: MediaCheckPlace,
  signal: AbortSignal,
): Promise<LookResult> {
  const store = await folderInPlace(deps, { task: CRON_TASKS.mediaCheck, signal }).catch(
    (err: unknown) => {
      if (signal.aborted) return null;
      throw err;
    },
  );
  const counts = { files: 0, damaged: 0, remade: 0, undone: 0, removed: 0, failed: 0 };
  const look: Look = {
    deps: { ...deps, store: store ?? deps.store },
    signal,
    counts,
    reasons: new Set(),
  };
  const next =
    store === null
      ? from
      : ((from === 'weekly' ? null : await lookAtMarked(look, from)) ?? (await lookAtAll(look)));
  const detail = [...look.reasons, JSON.stringify(counts)].join(': ');
  return { next, failed: counts.failed > 0, detail };
}
