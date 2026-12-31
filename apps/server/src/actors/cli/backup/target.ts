import { readdir } from 'node:fs/promises';
import { createDatabase, type Database } from '@kronaut/db';
import { sql } from 'kysely';
import { CommandError } from '../errors.ts';

export interface ImportTarget {
  readonly migrationUrl: string;
  readonly mediaDir: string;
}

// An older backup brings an instance_mark_restored() that leaves the sessions and the review links alone, or has no
// channel_connects yet. pg_restore empties the search path, which the guard on the links needs, and that guard asks who acts.
export const QUARANTINE = `SELECT public.instance_mark_restored();
DELETE FROM public.sessions;
DO $$ BEGIN
  IF to_regclass('public.channel_connects') IS NOT NULL THEN DELETE FROM public.channel_connects; END IF;
END $$;
SET LOCAL search_path = public, pg_temp;
SET LOCAL app.actor = 'cli';
UPDATE review_links SET revoked_at = now() WHERE revoked_at IS NULL;`;

async function withDatabase<T>(url: string, fn: (db: Database) => Promise<T>): Promise<T> {
  const db = createDatabase({
    connectionString: url,
    applicationName: 'kronaut-import',
    maxConnections: 1,
  });
  try {
    return await fn(db);
  } finally {
    await db.destroy();
  }
}

export async function checkTarget(deps: ImportTarget): Promise<void> {
  const tables = await withDatabase(deps.migrationUrl, (db) =>
    db.withActor({ kind: 'cli' }, async (trx) => {
      const result = await sql<{ n: number }>`
        select count(*)::int as n from pg_class
         where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`.execute(trx);
      return result.rows[0]?.n ?? 0;
    }),
  );
  if (tables > 0) throw new CommandError((m) => m.target_db_not_empty({}));
  let entries: string[] = [];
  try {
    entries = await readdir(deps.mediaDir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (entries.length > 0) throw new CommandError((m) => m.target_media_not_empty({}));
}

export async function readEpoch(migrationUrl: string): Promise<number> {
  return await withDatabase(migrationUrl, (db) =>
    db.withActor({ kind: 'cli' }, async (trx) => {
      const result = await sql<{
        restore_epoch: number;
      }>`select restore_epoch from instance_state`.execute(trx);
      const row = result.rows[0];
      if (row === undefined) throw new CommandError((m) => m.restored_no_state({}));
      return row.restore_epoch;
    }),
  );
}

export async function prepareDatabase(migrationUrl: string): Promise<void> {
  await withDatabase(migrationUrl, (db) =>
    db.withActor({ kind: 'cli' }, (trx) =>
      sql`
        DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kronaut_app') THEN
            CREATE ROLE kronaut_app NOLOGIN;
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kronaut_operator') THEN
            CREATE ROLE kronaut_operator NOLOGIN;
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kronaut_broker') THEN
            CREATE ROLE kronaut_broker NOLOGIN;
          END IF;
          -- An archive holds no rights on the database itself, and a new one allows everyone temporary tables.
          EXECUTE format('REVOKE TEMPORARY ON DATABASE %I FROM PUBLIC', current_database());
        END $$`.execute(trx),
    ),
  );
}
