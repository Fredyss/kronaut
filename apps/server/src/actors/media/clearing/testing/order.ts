import { AsyncLocalStorage } from 'node:async_hooks';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { expect, vi } from 'vitest';
import { owner, store } from '../../../../flow/posts/testing.ts';
import { advisoryLock, lockWaiters, whileHeld } from '../../../../testing/lock-wait.ts';
import { query, type Video } from '../testing.ts';
import { run, type Tally } from './runs.ts';

// A change to a row at which a transaction stops, with all the locks it has taken: the table and the condition of a
// trigger.
export type Gate = readonly [
  table: 'audit_events' | 'item_media' | 'media_assets' | 'security_events',
  when: string,
];

export const audited = (action: string): Gate => ['audit_events', `new.action = '${action}'`];

const BEGUN = audited('media.cleared');

async function build([table, when]: Gate): Promise<void> {
  await query(sql`
    create or replace function test_gate() returns trigger language plpgsql as $$
    begin
      perform pg_advisory_xact_lock(hashtextextended('test_gate', 0));
      return null;
    end $$`);
  const update = table === 'media_assets' ? 'update' : 'insert';
  await query(sql`create trigger test_gate after ${sql.raw(update)} on ${sql.table(table)}
                    for each row when (${sql.raw(when)}) execute function test_gate()`);
}

// Starts the second once the first waits, and lets both go on once the second waits too.
async function inRow<First, Second>(
  hold: (trx: TenantDb) => Promise<unknown>,
  first: () => Promise<First>,
  second: () => Promise<Second>,
): Promise<readonly [First, Second]> {
  const apart = AsyncLocalStorage.snapshot();
  let later: Promise<Second> | undefined;
  const one = await whileHeld(owner, hold, first, async () => {
    later = apart(second);
    later.catch(() => {});
    await vi.waitFor(async () => expect(await lockWaiters(owner)).toBe(2), {
      timeout: 10_000,
      interval: 25,
    });
  });
  if (later === undefined) throw new Error('the second never began');
  return [one, await later];
}

// The first stops at the gate, so the second waits for a lock of the first.
export async function inOrder<First, Second>(
  gate: Gate,
  first: () => Promise<First>,
  second: () => Promise<Second>,
): Promise<readonly [First, Second]> {
  await build(gate);
  try {
    return await inRow(advisoryLock('test_gate'), first, second);
  } finally {
    await query(sql`drop trigger test_gate on ${sql.table(gate[0])}`);
  }
}

// A run that has chosen the video and is about to clear it, and an event that comes a moment earlier.
export async function eventFirst<Answer>(
  gate: Gate,
  clip: Video,
  event: () => Promise<Answer>,
): Promise<readonly [Answer, Tally]> {
  const chosen = Promise.withResolvers<void>();
  const goOn = Promise.withResolvers<void>();
  const check: typeof store.check = async (key, ...given) => {
    if (key === clip.thumbnail.key) {
      chosen.resolve();
      await goOn.promise;
    }
    return await store.check(key, ...given);
  };
  const running = run({ store: { ...store, check } });
  await Promise.race([chosen.promise, running]);
  try {
    return await inOrder(gate, event, () => {
      goOn.resolve();
      return running;
    });
  } finally {
    goOn.resolve();
    await running.catch(() => {});
  }
}

export function clearingFirst<Answer>(
  event: () => Promise<Answer>,
): Promise<readonly [Tally, Answer]> {
  return inOrder(BEGUN, () => run(), event);
}
