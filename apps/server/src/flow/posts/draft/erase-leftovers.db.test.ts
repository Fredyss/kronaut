import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { fillTenantTables } from '../../../actors/workspace-export/testing/fill.ts';
import { type ExportsDb, startExports } from '../../../actors/workspace-export/testing/setup.ts';
import { eraseDeletedPosts } from './erase-deleted.ts';

let test: TestDatabase;
let fx: ExportsDb;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startExports(test);
});

afterAll(async () => {
  await fx?.stop();
  await test?.stop();
});

const PARTS = {
  posts: ['post_id', 'evergreen_post_id', 'copy_post_id'],
  post_variants: ['variant_id'],
  variant_items: ['item_id'],
  post_destinations: ['destination_id'],
  approval_requests: ['request_id', 'approval_request_id'],
} as const;

interface Reference {
  readonly table: string;
  readonly column: string;
  readonly id: string;
}

async function references(ids: ReadonlyMap<string, string>): Promise<Reference[]> {
  const columns = await fx.query(sql<{ table: string; column: string }>`
    select c.relname as "table", a.attname as "column"
      from pg_class c
      join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
       and not c.relispartition and a.atttypid = 'uuid'::regtype
     order by 1, 2`);
  return columns.flatMap(({ table, column }) => {
    const id = ids.get(column);
    return id === undefined ? [] : [{ table, column, id }];
  });
}

it('leaves nothing of an erased post but its audit rows, notifications and send records', async () => {
  const { workspaceId, label } = await fx.tenant('erase-all');
  const filled = await fillTenantTables(fx.owner, { label, workspaceId });
  const ids = new Map<string, string>();
  for (const [table, columns] of Object.entries(PARTS)) {
    for (const column of columns) ids.set(column, String(filled.get(table)?.id));
  }
  const all = await references(ids);
  await fx.owner.withActor({ kind: 'cli' }, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    for (const { table, column, id } of all) {
      await sql`update ${sql.table(table)} set ${sql.ref(column)} = ${id}
                 where workspace_id = ${workspaceId} and ${sql.ref(column)} is not null`.execute(
        trx,
      );
    }
    await sql`update posts set deleted_at = now() - interval '31 days'
               where workspace_id = ${workspaceId}`.execute(trx);
  });

  const detail = await eraseDeletedPosts({ db: fx.db, logger: pino({ level: 'silent' }) });
  expect(JSON.parse(detail)).toEqual({ workspaces: 1, posts: 1, failed: 0 });

  const left: string[] = [];
  for (const { table, column, id } of all) {
    const rows = await fx.query(
      sql`select 1 from ${sql.table(table)} where ${sql.ref(column)} = ${id} limit 1`,
    );
    if (rows.length > 0) left.push(`${table}.${column}`);
  }
  expect(left).toEqual([
    'audit_events.approval_request_id',
    'audit_events.post_id',
    'destination_resends.destination_id',
    'destination_sends.destination_id',
    'notifications.destination_id',
    'notifications.post_id',
  ]);
});

it('finds the comments on a post, on its items and under a comment through an index', async () => {
  const lookups = await fx.query(sql<{ columns: string; indexed: boolean }>`
    select (select string_agg(a.attname, ',' order by k.place)
              from unnest(f.conkey) with ordinality k(attnum, place)
              join pg_attribute a on a.attrelid = f.conrelid and a.attnum = k.attnum) as columns,
           exists (select from pg_index i
                    where i.indrelid = f.conrelid and i.indisvalid
                      and (i.indkey::int2[])[0:cardinality(f.conkey) - 1] @> f.conkey) as indexed
      from pg_constraint f
     where f.contype = 'f' and f.conrelid = 'comments'::regclass
       and f.confrelid in ('posts'::regclass, 'variant_items'::regclass, 'comments'::regclass)
     order by 1`);
  expect(lookups).toEqual([
    { columns: 'workspace_id,item_id', indexed: true },
    { columns: 'workspace_id,parent_id', indexed: true },
    { columns: 'workspace_id,post_id', indexed: true },
  ]);
});
