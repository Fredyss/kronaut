import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@kronaut/db';
import { sql } from 'kysely';

// What `kronaut restore-complete` does to the database a test runs on. Every session ends with it.
export async function markRestored(app: Database, operatorUrl: string): Promise<void> {
  await app.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
  const operator = createDatabase({ connectionString: operatorUrl });
  try {
    await operator.withActor({ kind: 'cli' }, (trx) =>
      sql`select instance_mark_restored()`.execute(trx),
    );
  } finally {
    await operator.destroy();
  }
}
