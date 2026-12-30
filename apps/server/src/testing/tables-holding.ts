import type { Database } from '@kronaut/db';
import { sql } from 'kysely';

export async function tablesHolding(owner: Database, text: string): Promise<string[]> {
  return await owner.withActor({ kind: 'cli' }, async (trx) => {
    const { rows: tables } = await sql<{ name: string }>`
      select format('%I.%I', table_schema, table_name) as name from information_schema.tables
       where table_type = 'BASE TABLE' and table_schema in ('public', 'graphile_worker')`.execute(
      trx,
    );
    const holding: string[] = [];
    for (const { name } of tables) {
      const { rows } = await sql<{ found: boolean }>`
        select exists (select 1 from ${sql.raw(name)} t where strpos(t::text, ${text}) > 0) as found`.execute(
        trx,
      );
      if (rows[0]?.found === true) holding.push(name);
    }
    return holding;
  });
}
