import type { TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';
import type { ExportedTable } from './tables.ts';

// One revision of a post can hold a megabyte, and a whole batch is in memory at once.
const FETCH_ROWS = 20;
const PIECE_LENGTH = 65_536;

function selected(table: ExportedTable): RawBuilder<unknown> {
  return sql.join(table.columns.map((column) => sql.ref(`t.${column}`)));
}

// RLS lets provider_apps show the server's own apps too, so every query names its workspace itself.
function rowsQuery(table: ExportedTable, workspaceId: string): RawBuilder<unknown> {
  const from = sql`select ${selected(table)} from ${sql.table(table.table)} t`;
  switch (table.filter) {
    case 'workspace':
      return sql`${from} where t.workspace_id = ${workspaceId}::uuid`;
    case 'self':
      return sql`${from} where t.id = ${workspaceId}::uuid`;
    case 'organization':
      return sql`${from} where t.id =
        (select w.organization_id from workspaces w where w.id = ${workspaceId}::uuid)`;
    case 'members':
      return sql`select ${selected(table)}, p.display_name, p.email
        from ${sql.table(table.table)} t join workspace_member_profiles() p using (user_id)
        where t.workspace_id = ${workspaceId}::uuid`;
  }
}

export interface Counter {
  rows: number;
}

export async function* tableAsJson(
  trx: TenantDb,
  workspaceId: string,
  table: ExportedTable,
  counter: Counter,
): AsyncGenerator<string> {
  await sql`
    declare export_rows no scroll cursor for
    select row_to_json(r)::text as line from (${rowsQuery(table, workspaceId)}) r
  `.execute(trx);
  let piece = '[';
  for (;;) {
    const { rows } = await sql<{ line: string }>`
      fetch ${sql.raw(String(FETCH_ROWS))} from export_rows
    `.execute(trx);
    for (const { line } of rows) {
      piece += `${counter.rows === 0 ? '' : ','}\n${line}`;
      counter.rows++;
      if (piece.length < PIECE_LENGTH) continue;
      yield piece;
      piece = '';
    }
    if (rows.length < FETCH_ROWS) break;
  }
  await sql`close export_rows`.execute(trx);
  yield `${piece}\n]\n`;
}
