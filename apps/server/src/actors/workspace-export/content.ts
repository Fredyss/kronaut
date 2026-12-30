import { Readable } from 'node:stream';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { fileExtension, type MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { ORIGINAL_COLUMNS, originalOf } from '../../records/original-availability/original.ts';
import type { Archive } from './archive.ts';
import { type Counter, tableAsJson } from './rows.ts';
import { EXPORTED_TABLES } from './tables.ts';

const FORMAT = 'kronaut-workspace-export';
const FORMAT_VERSION = 1;
const SYSTEM: Actor = { kind: 'system' };

export interface ContentDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly now: () => Temporal.Instant;
}

interface StoredFile {
  readonly folder: 'media' | 'thumbnails' | 'logos';
  readonly id: string;
  readonly storage_key: string;
  readonly mime: string | null;
  readonly bytes: string | number | bigint | null;
}

const LOGO_MIME = 'image/png';

function logos(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('brand_logos')
    .select(['id', 'storage_key', 'bytes'])
    .where('workspace_id', '=', workspaceId)
    .orderBy('id')
    .execute();
}

function thumbnails(trx: TenantDb, workspaceId: string, videoIds: readonly string[]) {
  if (videoIds.length === 0) return Promise.resolve([]);
  return trx
    .selectFrom('media_renditions')
    .select(['media_asset_id as id', 'storage_key', 'mime', 'bytes'])
    .where('workspace_id', '=', workspaceId)
    .where('media_asset_id', 'in', videoIds)
    .where('purpose', '=', 'thumb_768')
    .orderBy('media_asset_id')
    .execute();
}

interface Stored {
  readonly files: readonly StoredFile[];
  readonly cleared: readonly string[];
}

// An unfinished upload has no original, so it is no missing file either. Of a cleared video the
// thumbnail is what is left.
async function storedFiles(trx: TenantDb, workspaceId: string): Promise<Stored> {
  const media = await trx
    .selectFrom('media_assets')
    .select(['id', 'storage_key', 'mime', 'bytes', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .orderBy('id')
    .execute();
  const kept = media.filter((file) => originalOf(file) === 'stored');
  const cleared = media.filter((file) => originalOf(file) === 'cleared').map((file) => file.id);
  const left = await thumbnails(trx, workspaceId, cleared);
  const ofBrands = await logos(trx, workspaceId);
  const files = [
    ...kept.map((file) => ({ ...file, folder: 'media' as const })),
    ...left.map((file) => ({ ...file, folder: 'thumbnails' as const })),
    ...ofBrands.map((file) => ({ ...file, folder: 'logos' as const, mime: LOGO_MIME })),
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
function fileName({ folder, id, mime }: StoredFile): string {
  return `${folder}/${id}${fileExtension(mime)}`;
}

// A cleared video is listed as such, so its thumbnail doesn't make it a missing one as well.
async function addFiles(
  store: MediaStore,
  files: readonly StoredFile[],
  archive: Archive,
): Promise<string[]> {
  const missing: string[] = [];
  for (const file of files) {
    const opened = await store.open(file.storage_key);
    if (opened === null) {
      if (file.folder !== 'thumbnails') missing.push(file.id);
      continue;
    }
    const options = { compress: false, size: opened.size };
    await archive.add(fileName(file), opened.stream as Readable, options);
  }
  return missing;
}

export async function writeContent(
  deps: ContentDeps,
  workspaceId: string,
  archive: Archive,
): Promise<void> {
  const { takenAt, rows, stored } = await addData(deps, workspaceId, archive);
  const missing = await addFiles(deps.store, stored.files, archive);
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
