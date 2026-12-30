import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EXPORTED_TABLES } from './tables.ts';
import { TABLES_LEFT_OUT } from './tables-left-out.ts';

let test: TestDatabase;
let owner: Database;
let schema: Map<string, string[]>;

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
    sql<{ table: string; columns: string[] }>`
      select c.table_name as table, array_agg(c.column_name::text order by c.column_name) as columns
        from information_schema.columns c
        join pg_class k on k.oid = format('%I.%I', c.table_schema, c.table_name)::regclass
       where c.table_schema = 'public' and k.relkind in ('r', 'p') and not k.relispartition
       group by c.table_name
    `.execute(trx),
  );
  schema = new Map(rows.map((row) => [row.table, row.columns]));
});

afterAll(async () => {
  await owner?.destroy();
  await test?.stop();
});

const leftOut = Object.values(TABLES_LEFT_OUT).flat();

describe('the tables of an export', () => {
  it('decides about every table exactly once', () => {
    const decided = [...EXPORTED_TABLES.map(({ table }) => table), ...leftOut];
    expect(decided.sort()).toEqual([...schema.keys()].sort());
  });

  it.each(EXPORTED_TABLES)('decides about every column of $table exactly once', (exported) => {
    const decided = [...exported.columns, ...Object.keys(exported.left)];
    expect(decided.sort()).toEqual(schema.get(exported.table));
  });

  it('exports no column whose name says that it holds a secret', () => {
    const secret = /cipher|nonce|wrapped_dek|token|secret|password|otp_hash|private/;
    const suspects = EXPORTED_TABLES.flatMap(({ table, columns }) =>
      columns.filter((column) => secret.test(column)).map((column) => `${table}.${column}`),
    );
    expect(suspects).toEqual(['webhook_endpoints.previous_secret_expires_at']);
  });

  it('gives every table its own file', () => {
    const files = EXPORTED_TABLES.map(({ file }) => file);
    expect(new Set(files).size).toBe(files.length);
  });
});
