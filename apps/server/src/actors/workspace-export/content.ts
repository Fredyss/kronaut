import { Readable } from 'node:stream';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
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
  readonly folder: 'media' | 'logos';
  readonly id: string;
  readonly storage_key: string;
  readonly mime: string | null;
}

const LOGO_MIME = 'image/png';
const EXTENSIONS: ReadonlyMap<string | null, string> = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['video/mp4', '.mp4'],
]);

// A purged or unfinished file has no master, so it is no missing file either.
function masters(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('media_assets')
    .where('workspace_id', '=', workspaceId)
    .where('state', '=', 'ready')
    .where('original_purged_at', 'is', null);
}

function logos(trx: TenantDb, workspaceId: string) {
  return trx.selectFrom('brand_logos').where('workspace_id', '=', workspaceId);
}

async function storedFiles(trx: TenantDb, workspaceId: string): Promise<StoredFile[]> {
  const columns = ['id', 'storage_key'] as const;
  const media = await masters(trx, workspaceId)
    .select([...columns, 'mime'])
    .orderBy('id')
    .execute();
  const ofBrands = await logos(trx, workspaceId).select(columns).orderBy('id').execute();
  return [
    ...media.map((file) => ({ ...file, folder: 'media' as const })),
    ...ofBrands.map((file) => ({ ...file, folder: 'logos' as const, mime: LOGO_MIME })),
  ];
}

export async function storedBytes(db: Database, workspaceId: string): Promise<number> {
  const total = sql<string>`coalesce(sum(bytes), 0)`.as('bytes');
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const media = await masters(trx, workspaceId).select(total).executeTakeFirstOrThrow();
    const ofBrands = await logos(trx, workspaceId).select(total).executeTakeFirstOrThrow();
    return Number(media.bytes) + Number(ofBrands.bytes);
  });
}

interface Data {
  readonly takenAt: Temporal.Instant;
  readonly rows: Readonly<Record<string, number>>;
  readonly files: readonly StoredFile[];
}

function addData(deps: ContentDeps, workspaceId: string, archive: Archive): Promise<Data> {
  const snapshot = async (trx: TenantDb): Promise<Data> => {
    await sql`set local time zone 'UTC'`.execute(trx);
    const files = await storedFiles(trx, workspaceId);
    const takenAt = deps.now();
    const rows: Record<string, number> = {};
    for (const table of EXPORTED_TABLES) {
      const name = `data/${table.file}.json`;
      const counter: Counter = { rows: 0 };
      const source = Readable.from(tableAsJson(trx, workspaceId, table, counter));
      await archive.add(name, source, { compress: true });
      rows[name] = counter.rows;
    }
    return { takenAt, rows, files };
  };
  return deps.db.withTenant(workspaceId, SYSTEM, snapshot, { snapshot: true });
}

// The storage key of a photo or video has no extension.
function fileName({ folder, id, mime }: StoredFile): string {
  return `${folder}/${id}${EXTENSIONS.get(mime) ?? ''}`;
}

async function addFiles(
  store: MediaStore,
  files: readonly StoredFile[],
  archive: Archive,
): Promise<string[]> {
  const missing: string[] = [];
  for (const file of files) {
    const opened = await store.open(file.storage_key);
    if (opened === null) {
      missing.push(file.id);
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
  const { takenAt, rows, files } = await addData(deps, workspaceId, archive);
  const missing = await addFiles(deps.store, files, archive);
  const manifest = {
    format: FORMAT,
    version: FORMAT_VERSION,
    workspaceId,
    takenAt: takenAt.toString(),
    rows,
    missing,
  };
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  await archive.add('manifest.json', Readable.from([text]), { compress: true });
}
