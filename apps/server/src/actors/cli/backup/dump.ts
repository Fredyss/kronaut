import { createDatabase, type TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { storedFileRows } from '../../../records/original-availability/damaged-count.ts';
import { CommandError } from '../errors.ts';
import { mediaKeysSchema } from './manifest.ts';
import type { MediaRow } from './older-copies.ts';
import type { PgTools } from './pg-tools.ts';
import { type SpooledFile, spool } from './spool.ts';

interface DumpSource {
  readonly migrationUrl: string;
  readonly pg: PgTools;
}

export interface Snapshot {
  readonly schemaVersion: number;
  readonly kekVersions: number[];
  readonly mediaKeys: Readonly<Record<string, string>>;
  // False for a database from before the stored files were encrypted, which may lack tables and columns.
  readonly knowsMediaKeys: boolean;
}

async function withExport<T>(migrationUrl: string, fn: (trx: TenantDb) => Promise<T>): Promise<T> {
  let first: unknown;
  let lost: Error | undefined;
  const db = createDatabase({
    connectionString: migrationUrl,
    applicationName: 'kronaut-export',
    maxConnections: 1,
    onPoolError: (error) => {
      lost ??= error;
    },
  });
  try {
    return await db.withActor({ kind: 'cli' }, async (trx) => {
      try {
        return await fn(trx);
      } catch (error) {
        first = error;
        throw error;
      }
    });
  } catch (error) {
    // Without a connection the rollback fails too, and its error would hide the first one.
    throw first ?? lost ?? error;
  } finally {
    await db.destroy();
  }
}

// A database that isn't migrated yet has no such column.
const MEDIA_KEYS = sql<unknown>`(select to_jsonb(s) -> 'media_keys' from public.instance_state s)`;

export async function mediaRows(
  migrationUrl: string,
  keys: readonly string[],
): Promise<ReadonlyMap<string, MediaRow>> {
  return await withExport(migrationUrl, (trx) => storedFileRows(trx, keys));
}

export async function mediaKeysNow(migrationUrl: string): Promise<Snapshot['mediaKeys']> {
  const { rows } = await withExport(migrationUrl, (trx) =>
    sql<{ keys: unknown }>`select ${MEDIA_KEYS} as keys`.execute(trx),
  );
  return mediaKeysSchema.parse(rows[0]?.keys ?? {});
}

async function readAndDump(
  { migrationUrl, pg }: DumpSource,
  path: string,
  trx: TenantDb,
): Promise<{ snapshot: Snapshot; dump: SpooledFile }> {
  const columns = await sql<{ table_name: string; column_name: string }>`
    select c.relname as table_name, a.attname as column_name
      from pg_attribute a join pg_class c on c.oid = a.attrelid
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
       and not c.relispartition and a.attnum > 0 and not a.attisdropped
       and a.attname ~ 'kek_version$'
     order by 1, 2`.execute(trx);
  if (columns.rows.length === 0) throw new CommandError((m) => m.no_schema({}));
  const versions = sql.join(
    columns.rows.map(
      (column) => sql`select ${sql.ref(column.column_name)}::int as v
                        from ${sql.table(column.table_name)}`,
    ),
    sql` union `,
  );
  const result = await sql<{
    snapshot: string;
    schema_version: number | null;
    instance_started: boolean;
    kek_versions: number[];
    media_keys: unknown;
  }>`
    select pg_export_snapshot() as snapshot,
           (select max(version) from kronaut_meta.migrations) as schema_version,
           exists (select 1 from public.instance_state) as instance_started,
           array(select v from (${versions}) k where v is not null order by v) as kek_versions,
           ${MEDIA_KEYS} as media_keys
  `.execute(trx);
  const row = result.rows[0];
  if (row?.schema_version == null) throw new CommandError((m) => m.no_migrations({}));
  if (!row.instance_started) {
    throw new CommandError((m) => m.never_started({}));
  }
  const dump = await spool(path, (sink) => pg.dump(migrationUrl, row.snapshot, sink));
  return {
    snapshot: {
      schemaVersion: row.schema_version,
      kekVersions: row.kek_versions,
      mediaKeys: mediaKeysSchema.parse(row.media_keys ?? {}),
      knowsMediaKeys: row.media_keys !== null,
    },
    dump,
  };
}

export async function dumpDatabase(
  deps: DumpSource,
  path: string,
): Promise<{ snapshot: Snapshot; dump: SpooledFile }> {
  return await withExport(deps.migrationUrl, async (trx) => await readAndDump(deps, path, trx));
}
