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

interface Master {
  readonly id: string;
  readonly storage_key: string;
}

// A purged or unfinished file has no master, so it is no missing file either.
function masters(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('media_assets')
    .where('workspace_id', '=', workspaceId)
    .where('state', '=', 'ready')
    .where('original_purged_at', 'is', null);
}

export async function mediaBytes(db: Database, workspaceId: string): Promise<number> {
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const { bytes } = await masters(trx, workspaceId)
      .select(sql<string>`coalesce(sum(bytes), 0)`.as('bytes'))
      .executeTakeFirstOrThrow();
    return Number(bytes);
  });
}

interface Data {
  readonly takenAt: Temporal.Instant;
  readonly rows: Readonly<Record<string, number>>;
  readonly media: readonly Master[];
}

function addData(deps: ContentDeps, workspaceId: string, archive: Archive): Promise<Data> {
  const snapshot = async (trx: TenantDb): Promise<Data> => {
    await sql`set local time zone 'UTC'`.execute(trx);
    const media = await masters(trx, workspaceId)
      .select(['id', 'storage_key'])
      .orderBy('id')
      .execute();
    const takenAt = deps.now();
    const rows: Record<string, number> = {};
    for (const table of EXPORTED_TABLES) {
      const name = `data/${table.file}.json`;
      const counter: Counter = { rows: 0 };
      const source = Readable.from(tableAsJson(trx, workspaceId, table, counter));
      await archive.add(name, source, { compress: true });
      rows[name] = counter.rows;
    }
    return { takenAt, rows, media };
  };
  return deps.db.withTenant(workspaceId, SYSTEM, snapshot, { snapshot: true });
}

function mediaName({ id, storage_key }: Master): string {
  const dot = storage_key.indexOf('.');
  return `media/${id}${dot === -1 ? '' : storage_key.slice(dot)}`;
}

async function addMedia(
  store: MediaStore,
  media: readonly Master[],
  archive: Archive,
): Promise<string[]> {
  const missing: string[] = [];
  for (const master of media) {
    const opened = await store.open(master.storage_key);
    if (opened === null) {
      missing.push(master.id);
      continue;
    }
    const options = { compress: false, size: opened.size };
    await archive.add(mediaName(master), opened.stream as Readable, options);
  }
  return missing;
}

export async function writeContent(
  deps: ContentDeps,
  workspaceId: string,
  archive: Archive,
): Promise<void> {
  const { takenAt, rows, media } = await addData(deps, workspaceId, archive);
  const missing = await addMedia(deps.store, media, archive);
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
