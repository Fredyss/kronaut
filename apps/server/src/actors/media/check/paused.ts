import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

// No file goes while publishing is paused (ADR-0123): a restore that waits for its release may still need it.
export async function isPaused(trx: TenantDb): Promise<boolean> {
  const { rows } = await sql<{ paused: boolean }>`select instance_paused() as paused`.execute(trx);
  return rows[0]?.paused !== false;
}
