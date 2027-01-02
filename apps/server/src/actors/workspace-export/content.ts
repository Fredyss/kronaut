import { Readable } from 'node:stream';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { fileExtension, type MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { originalOf, SHOWN_COLUMNS } from '../../records/original-availability/original.ts';
import { checkFile, type StoredFile } from '../../records/original-availability/stored-files.ts';
import type { Archive } from './archive.ts';
import { type Counter, tableAsJson } from './rows.ts';
import { EXPORTED_TABLES } from './tables.ts';

const FORMAT = 'kronaut-workspace-export';
const FORMAT_VERSION = 1;
const SYSTEM: Actor = { kind: 'system' };

export interface ContentDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

interface FileRow {
  readonly id: string;
  readonly storage_key: string;
  readonly sha256: Buffer | null;
  readonly damaged_at: Date | null;
  readonly mime: string | null;
  readonly bytes: string | number | bigint | null;
}

interface ExportedFile extends FileRow {
  readonly kind: StoredFile['kind'];
}

const FOLDERS: Readonly<Record<StoredFile['kind'], string>> = {
  original: 'media',
  thumbnail: 'thumbnails',
  logo: 'logos',
};
const LOGO_MIME = 'image/png';

function logos(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('brand_logos')
    .select(['id', 'storage_key', 'sha256', 'damaged_at', 'bytes'])
    .where('workspace_id', '=', workspaceId)
    .orderBy('id')
    .execute();
}

function thumbnails(trx: TenantDb, workspaceId: string, videoIds: readonly string[]) {
  if (videoIds.length === 0) return Promise.resolve([]);
  return trx
    .selectFrom('media_renditions')
    .select(['media_asset_id as id', 'storage_key', 'sha256', 'damaged_at', 'mime', 'bytes'])
    .where('workspace_id', '=', workspaceId)
    .where('media_asset_id', 'in', videoIds)
    .where('purpose', '=', 'thumb_768')
    .orderBy('media_asset_id')
    .execute();
}

interface Stored {
  readonly files: readonly ExportedFile[];
  readonly cleared: readonly string[];
}

// An unfinished upload has no original, so it is no missing file either. Of a cleared video the
// thumbnail is what is left.
async function storedFiles(trx: TenantDb, workspaceId: string): Promise<Stored> {
  const media = await trx
    .selectFrom('media_assets')
    .select(['id', 'storage_key', 'sha256', 'mime', 'bytes', ...SHOWN_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .orderBy('id')
    .execute();
  const kept = media.filter((file) => originalOf(file) === 'stored');
  const cleared = media.filter((file) => originalOf(file) === 'cleared').map((file) => file.id);
  const left = await thumbnails(trx, workspaceId, cleared);
  const ofBrands = await logos(trx, workspaceId);
  const files = [
    ...kept.map((file) => ({ ...file, kind: 'original' as const })),
    ...left.map((file) => ({ ...file, kind: 'thumbnail' as const })),
    ...ofBrands.map((file) => ({ ...file, kind: 'logo' as const, mime: LOGO_MIME })),
  ];
  return { files, cleared };
}

export async function storedBytes(db: Database, workspaceId: string): Promise<number> {
  const { files } = await db.withTenant(workspaceId, SYSTEM, (trx) =>
    storedFiles(trx, workspaceId),
  );
  return files.reduce((total, { bytes }) => total + Number(bytes ?? 0), 0);
}

interface Data {
  readonly takenAt: Temporal.Instant;
  readonly rows: Readonly<Record<string, number>>;
  readonly stored: Stored;
}

function addData(deps: ContentDeps, workspaceId: string, archive: Archive): Promise<Data> {
  const snapshot = async (trx: TenantDb): Promise<Data> => {
    await sql`set local time zone 'UTC'`.execute(trx);
    const stored = await storedFiles(trx, workspaceId);
    const takenAt = deps.now();
    const rows: Record<string, number> = {};
    for (const table of EXPORTED_TABLES) {
      const name = `data/${table.file}.json`;
      const counter: Counter = { rows: 0 };
      const source = Readable.from(tableAsJson(trx, workspaceId, table, counter));
      await archive.add(name, source, { compress: true });
      rows[name] = counter.rows;
    }
    return { takenAt, rows, stored };
  };
  return deps.db.withTenant(workspaceId, SYSTEM, snapshot, { snapshot: true });
}

// The storage key of a photo or video has no extension.
function fileName({ kind, id, mime }: ExportedFile): string {
  return `${FOLDERS[kind]}/${id}${fileExtension(mime)}`;
}

// Checked in full before it is added, because a file that breaks off inside the archive can't be taken out again. A
// store that can't open files at all fails the run, which is tried again, so that it doesn't list everything as missing.
async function openGood(
  deps: ContentDeps,
  workspaceId: string,
  file: ExportedFile,
  signal: AbortSignal,
) {
  const { kind, storage_key: key, sha256, damaged_at } = file;
  if (sha256 === null) throw new Error(`stored file ${file.id} has no hash`);
  const about = { workspaceId, kind, key, sha256, marked: damaged_at !== null };
  const state = await checkFile(deps, about, signal);
  if (state === 'damaged') return null;
  const opened = await deps.store.open(key);
  if (state === 'good' || opened === null) return opened;
  (opened.stream as Readable).destroy();
  return null;
}

// A cleared video is listed as such, so its thumbnail doesn't make it a missing one as well.
async function addFiles(
  deps: ContentDeps,
  { workspaceId, archive, signal }: Target,
  files: readonly ExportedFile[],
): Promise<string[]> {
  const missing: string[] = [];
  for (const file of files) {
    const opened = await openGood(deps, workspaceId, file, signal);
    if (opened === null) {
      if (file.kind !== 'thumbnail') missing.push(file.id);
      continue;
    }
    const options = { compress: false, size: opened.size };
    await archive.add(fileName(file), opened.stream as Readable, options);
  }
  return missing;
}

export interface Target {
  readonly workspaceId: string;
  readonly archive: Archive;
  readonly signal: AbortSignal;
}

export async function writeContent(deps: ContentDeps, target: Target): Promise<void> {
  const { workspaceId, archive } = target;
  const { takenAt, rows, stored } = await addData(deps, workspaceId, archive);
  const missing = await addFiles(deps, target, stored.files);
  const manifest = {
    format: FORMAT,
    version: FORMAT_VERSION,
    workspaceId,
    takenAt: takenAt.toString(),
    rows,
    missing,
    cleared: stored.cleared,
  };
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  await archive.add('manifest.json', Readable.from([text]), { compress: true });
}
