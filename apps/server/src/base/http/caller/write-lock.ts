import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

const key = (userId: string) => sql`hashtextextended(${`user_writes:${userId}`}, 0)`;

// A person's writes run beside each other under this shared lock. The row locks alone would let a stream of them keep
// a sign-out waiting; here a write that comes after the sign-out waits for it. Always before a lock on the session.
export async function joinWrites(trx: TenantDb, userId: string): Promise<void> {
  await sql`select pg_advisory_xact_lock_shared(${key(userId)})`.execute(trx);
}

export async function stopWrites(trx: TenantDb, userId: string): Promise<void> {
  await sql`select pg_advisory_xact_lock(${key(userId)})`.execute(trx);
}
