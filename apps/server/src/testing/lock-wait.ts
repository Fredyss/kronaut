import { AsyncLocalStorage } from 'node:async_hooks';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { expect, vi } from 'vitest';

const SYSTEM = { kind: 'system' } as const;

export function lockWaiters(db: Database): Promise<number> {
  return db.withActor(SYSTEM, async (trx) => {
    const { rows } = await sql<{ count: number }>`
      select count(*)::int as count from pg_stat_activity where wait_event_type = 'Lock'
    `.execute(trx);
    return rows[0]?.count ?? 0;
  });
}

// Runs a request that the admins of a workspace start while they still are, and that goes on once they no longer are.
export async function whileDemoted<T = Response>(
  root: Database,
  workspaceId: string,
  request: () => Promise<T>,
): Promise<T> {
  const change = (from: string, to: string, ids: readonly string[] | null) => (trx: TenantDb) =>
    trx
      .updateTable('memberships')
      .set({ role: to })
      .where('workspace_id', '=', workspaceId)
      .where('role', '=', from)
      .$if(ids !== null, (query) => query.where('user_id', 'in', ids ?? []))
      .returning('user_id')
      .execute();
  let demoted: string[] = [];
  try {
    return await whileHeld(
      root,
      async (trx) => {
        demoted = (await change('admin', 'editor', null)(trx)).map((row) => row.user_id);
        expect(demoted).not.toEqual([]);
      },
      request,
    );
  } finally {
    if (demoted.length > 0) await root.withActor(SYSTEM, change('editor', 'admin', demoted));
  }
}

export function advisoryLock(key: string) {
  return (trx: TenantDb) =>
    sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`.execute(trx);
}

export function isLockFree(db: Database, key: string): Promise<boolean> {
  return db.withActor(SYSTEM, async (trx) => {
    const { rows } = await sql<{ free: boolean }>`
      select pg_try_advisory_xact_lock(hashtextextended(${key}, 0)) as free
    `.execute(trx);
    return rows[0]?.free === true;
  });
}

export function isQueueFree(db: Database, accountId: string): Promise<boolean> {
  return isLockFree(db, `queue:${accountId}`);
}

export async function whileHeld<T = Response>(
  db: Database,
  hold: (trx: TenantDb) => Promise<unknown>,
  request: () => Promise<T>,
  onceWaiting: () => void | Promise<void> = () => {},
): Promise<T> {
  // The request stands on its own: the broker refuses a call made inside a transaction, which the hold here is.
  const apart = AsyncLocalStorage.snapshot();
  const [pending] = await db.withActor(SYSTEM, async (trx) => {
    await hold(trx);
    const call = apart(request);
    // It can fail as soon as the lock is gone, before the last line here waits for it.
    call.catch(() => {});
    await vi.waitFor(async () => expect(await lockWaiters(db)).toBeGreaterThan(0), {
      timeout: 10_000,
      interval: 25,
    });
    await onceWaiting();
    return [call];
  });
  if (pending === undefined) throw new Error('no request');
  return await pending;
}
