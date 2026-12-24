import { AsyncLocalStorage } from 'node:async_hooks';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { expect, vi } from 'vitest';

const SYSTEM = { kind: 'system' } as const;

function lockWaiters(db: Database): Promise<number> {
  return db.withActor(SYSTEM, async (trx) => {
    const { rows } = await sql<{ count: number }>`
      select count(*)::int as count from pg_stat_activity where wait_event_type = 'Lock'
    `.execute(trx);
    return rows[0]?.count ?? 0;
  });
}

export function advisoryLock(key: string) {
  return (trx: TenantDb) =>
    sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`.execute(trx);
}

export async function whileHeld<T = Response>(
  db: Database,
  hold: (trx: TenantDb) => Promise<unknown>,
  request: () => Promise<T>,
  onceWaiting: () => void = () => {},
): Promise<T> {
  // The request stands on its own: the broker refuses a call made inside a transaction, which the hold here is.
  const apart = AsyncLocalStorage.snapshot();
  const [pending] = await db.withActor(SYSTEM, async (trx) => {
    await hold(trx);
    const calls = [apart(request)];
    await vi.waitFor(async () => expect(await lockWaiters(db)).toBeGreaterThan(0), {
      timeout: 10_000,
      interval: 25,
    });
    onceWaiting();
    return calls;
  });
  if (pending === undefined) throw new Error('no request');
  return await pending;
}
