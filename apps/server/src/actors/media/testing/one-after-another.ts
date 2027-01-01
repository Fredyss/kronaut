import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { expect, vi } from 'vitest';
import { asUser, type MediaDb } from './db.ts';

async function waiting(trx: TenantDb): Promise<number> {
  const { rows } = await sql<{ n: number }>`
    select count(distinct pid)::int as n from pg_locks where not granted
  `.execute(trx);
  return rows[0]?.n ?? 0;
}

// Starts each request once the one before it waits for a lock or has ended, and lets go of what it holds after the last.
export async function oneAfterAnother<T>(
  media: MediaDb,
  hold: (trx: TenantDb) => Promise<unknown>,
  requests: readonly (() => Promise<T>)[],
): Promise<T[]> {
  const started: Promise<T>[] = [];
  let ended = 0;
  await media.db.withTenant(media.a.workspaceId, asUser(media.a), async (trx) => {
    await hold(trx);
    for (const request of requests) {
      const next = request().finally(() => {
        ended += 1;
      });
      next.catch(() => undefined);
      started.push(next);
      await vi.waitFor(async () => expect((await waiting(trx)) + ended).toBe(started.length), 5000);
    }
  });
  return await Promise.all(started);
}

export const sharing = (id: string) => (trx: TenantDb) =>
  trx.selectFrom('media_assets').select('id').where('id', '=', id).forShare().execute();
