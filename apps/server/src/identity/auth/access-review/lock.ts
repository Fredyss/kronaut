import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

// A new key or agent and its sponsor's confirmation wait for each other, so none slips in unseen between them.
export async function lockSponsor(trx: TenantDb, userId: string): Promise<void> {
  const name = `sponsored-grants:${userId}`;
  await sql`select pg_advisory_xact_lock(hashtextextended(${name}, 0))`.execute(trx);
}
