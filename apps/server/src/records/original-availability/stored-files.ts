import type { Actor, Database, TenantDb } from '@kronaut/db';
import { type FileCheck, type MediaStore, readObject } from '@kronaut/media';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import type { RequestContext } from '../../base/http/request.ts';
import { graceOver } from '../../base/workspaces/open.ts';
import { lockStorageKeys } from './key-lock.ts';
import { ORIGINAL_COLUMNS, ORIGINAL_STORED, originalOf } from './original.ts';

export type FileState = FileCheck['state'];

export interface StoredFile {
  readonly workspaceId: string;
  readonly kind: 'original' | 'thumbnail' | 'logo';
  readonly key: string;
  readonly sha256: Buffer;
  readonly marked: boolean;
}

export interface StoredFilesDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly logger: Logger;
}

export interface StoredBytes {
  readonly storage_key: string;
  readonly sha256: Buffer;
  readonly bytes: string;
  readonly marked: boolean;
}

// For a query that reads the row of a file `readStored` is asked for.
export const MARKED = sql<boolean>`(damaged_at is not null)`.as('marked');

export interface MediaOfWorkspace {
  readonly workspaceId: string;
  readonly mediaIds: readonly string[];
}

const SYSTEM: Actor = { kind: 'system' };
const TABLES = {
  original: sql.table('media_assets'),
  thumbnail: sql.table('media_renditions'),
  logo: sql.table('brand_logos'),
} as const;

function mark(
  { kind, workspaceId, key }: Pick<StoredFile, 'kind' | 'workspaceId' | 'key'>,
  good: boolean,
) {
  return sql`
    update ${TABLES[kind]}
       set damaged_at = ${good ? null : sql`coalesce(damaged_at, now())`}
           ${kind === 'original' ? sql`, free_since = null` : sql``}
     where workspace_id = ${workspaceId} and storage_key = ${key}
       and ${kind === 'original' ? ORIGINAL_STORED : sql`true`}`;
}

// Files are removed together with their rows, and those of a closed workspace before them once its 7 days are over.
// Nobody misses a file like that.
async function markNamed(trx: TenantDb, file: StoredFile, good: boolean): Promise<boolean> {
  const kept = sql`exists (
    select 1 from workspaces where id = ${file.workspaceId} and not ${graceOver()})`;
  const { numAffectedRows } = await sql`${mark(file, good)} and ${kept}`.execute(trx);
  return numAffectedRows !== undefined && numAffectedRows > 0n;
}

// The one place that compares a stored file with its row and sets the mark. An upload that puts the file back, an undone
// clearing and a new thumbnail empty it too. A video whose mark changes starts its wait to be cleared again.
export async function checkFile(
  { db, store, logger }: StoredFilesDeps,
  file: StoredFile,
  signal?: AbortSignal,
): Promise<FileState> {
  const { workspaceId, kind, key, sha256 } = file;
  const seen = await store.check(key, sha256, signal);
  if ((seen.state === 'good') !== file.marked) return seen.state;
  // An upload may have put the file back meanwhile, so what goes into the row is read under the lock it takes.
  const { found, named } = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    await lockStorageKeys(trx, [key]);
    const again = await store.check(key, sha256, signal);
    return { found: again, named: await markNamed(trx, file, again.state === 'good') };
  });
  if (!named) return found.state;
  const about = { workspaceId, kind, key };
  if (found.state === 'good') logger.info(about, 'a damaged file is good again');
  if (found.state === 'damaged') logger.error(about, 'a stored file has other bytes than it had');
  if (found.state === 'away') {
    logger.error({ ...about, err: found.cause }, 'a stored file is missing or unreadable');
  }
  return found.state;
}

// Null for a medium without a file that should be there.
async function originals(
  { db }: StoredFilesDeps,
  { workspaceId, mediaIds }: MediaOfWorkspace,
): Promise<(StoredFile | null)[]> {
  if (mediaIds.length === 0) return [];
  const rows = await db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['id', 'storage_key', 'sha256', 'damaged_at', ...ORIGINAL_COLUMNS])
      .where('workspace_id', '=', workspaceId)
      .where('id', 'in', mediaIds)
      .execute(),
  );
  return mediaIds.map((id) => {
    const row = rows.find((one) => one.id === id);
    if (row === undefined || row.sha256 === null || originalOf(row) !== 'stored') return null;
    const { storage_key: key, sha256, damaged_at } = row;
    return { workspaceId, kind: 'original', key, sha256, marked: damaged_at !== null };
  });
}

// What is wrong with the originals, marked or not. One with other bytes counts more than one that is only away.
export async function checkOriginals(
  deps: StoredFilesDeps,
  media: MediaOfWorkspace,
  signal?: AbortSignal,
): Promise<FileState> {
  let worst: FileState = 'good';
  for (const file of await originals(deps, media)) {
    const state = file === null ? 'away' : await checkFile(deps, file, signal);
    if (state === 'damaged') return state;
    if (state === 'away') worst = state;
  }
  return worst;
}

export interface MarkedOriginal {
  readonly id: string;
  readonly key: string;
  readonly sha256: Buffer;
}

export async function markedOriginals(
  trx: TenantDb,
  { workspaceId, mediaIds }: MediaOfWorkspace,
): Promise<MarkedOriginal[]> {
  if (mediaIds.length === 0) return [];
  const rows = await trx
    .selectFrom('media_assets')
    .select(['id', 'storage_key', 'sha256'])
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', mediaIds)
    .where('damaged_at', 'is not', null)
    .where(ORIGINAL_STORED)
    .execute();
  return rows.map(({ id, storage_key: key, sha256 }) => {
    if (sha256 === null) throw new Error(`media asset ${id} is stored without a hash`);
    return { id, key, sha256 };
  });
}

// The bytes for something that is made from the file now, or null when they aren't what the row names. The mark follows
// what the read found. Not for the inside of a transaction, because it opens one of its own.
export async function readStored(
  deps: StoredFilesDeps,
  { workspaceId, kind }: Pick<StoredFile, 'workspaceId' | 'kind'>,
  { storage_key: key, sha256, bytes, marked }: StoredBytes,
): Promise<Uint8Array | null> {
  const file: StoredFile = { workspaceId, kind, key, sha256, marked };
  const read = await readObject(deps.store, key, { sha256, bytes: Number(bytes) }).catch((err) => {
    deps.logger.warn({ err, workspaceId, kind, key }, 'a stored file can’t be used');
    return null;
  });
  if ((read === null) !== marked) await checkFile(deps, file);
  return read;
}

// The originals whose file is still wrong. A mark is only a note, so each marked file is read again, and one without a
// mark is good until a publish says otherwise. A good one keeps its mark here: whoever schedules a post must not change a
// row before they hold all their media. Ask before anything locks a channel's queue or a row of these media: an upload
// and scheduling a post take the storage key first and those after it.
export async function stillDamaged(
  trx: TenantDb,
  store: MediaStore,
  media: MediaOfWorkspace,
): Promise<ReadonlySet<string>> {
  const marked = await markedOriginals(trx, media);
  if (marked.length === 0) return new Set();
  await lockStorageKeys(
    trx,
    marked.map(({ key }) => key),
  );
  const { workspaceId } = media;
  const damaged = new Set<string>();
  // Asked again under the locks: whoever held them may have found a file good or put it back.
  const mediaIds = marked.map(({ id }) => id);
  for (const { id, key, sha256 } of await markedOriginals(trx, { workspaceId, mediaIds })) {
    if ((await store.check(key, sha256)).state !== 'good') damaged.add(id);
  }
  return damaged;
}

async function isGoodAgain(
  trx: TenantDb,
  store: MediaStore,
  workspaceId: string,
  { id, key }: MarkedOriginal,
): Promise<boolean> {
  await lockStorageKeys(trx, [key]);
  const [file] = await markedOriginals(trx, { workspaceId, mediaIds: [id] });
  if (file === undefined) return true;
  if ((await store.check(file.key, file.sha256)).state !== 'good') return false;
  await mark({ workspaceId, kind: 'original', key: file.key }, true).execute(trx);
  return true;
}

// The same answer for a request that only shows it, and here a good file loses its mark. The files are read outside a
// transaction, so many people who look at one damaged file don't use up the connections to the database. Each good one
// has a transaction of its own, so nobody waits for a row with another one in hand.
export async function damagedAmong(
  ctx: Pick<RequestContext, 'tenant'>,
  store: MediaStore,
  {
    workspaceId,
    marked,
  }: { readonly workspaceId: string; readonly marked: readonly MarkedOriginal[] },
): Promise<ReadonlySet<string>> {
  const damaged = new Set<string>();
  for (const file of marked) {
    const { state } = await store.check(file.key, file.sha256);
    const good =
      state === 'good' && (await ctx.tenant((trx) => isGoodAgain(trx, store, workspaceId, file)));
    if (!good) damaged.add(file.id);
  }
  return damaged;
}
