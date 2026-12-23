import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';

export const MICRO_USD = 1_000_000;

export function monthOf(now: Temporal.Instant): Temporal.PlainDate {
  return now.toZonedDateTimeISO('UTC').toPlainDate().with({ day: 1 });
}

function keyOf(month: Temporal.PlainDate): string {
  return `app:assistant:${month.toPlainYearMonth().toString()}`;
}

// Elsewhere in rate_buckets tokens is what is left. Here it is what was spent, in millionths of a dollar.
export async function lockMonth(trx: TenantDb, month: Temporal.PlainDate): Promise<void> {
  const start = month.toZonedDateTime('UTC').toInstant();
  const end = month.add({ months: 1 }).toZonedDateTime('UTC').toInstant();
  await trx
    .insertInto('rate_buckets')
    .values({
      key: keyOf(month),
      kind: 'window_quota',
      capacity: 0,
      tokens: 0,
      window_start: toDate(start),
      window_secs: end.since(start).total('seconds'),
      // Only keeps the purge of idle rows away until the month is over.
      blocked_until: toDate(end),
    })
    .onConflict((conflict) => conflict.column('key').doNothing())
    .execute();
  await trx
    .selectFrom('rate_buckets')
    .select('key')
    .where('key', '=', keyOf(month))
    .forUpdate()
    .executeTakeFirstOrThrow();
}

export async function reserve(
  trx: TenantDb,
  month: Temporal.PlainDate,
  { amount, cap }: { readonly amount: number; readonly cap: number | null },
): Promise<number | null> {
  let update = trx
    .updateTable('rate_buckets')
    .set({
      tokens: sql`tokens + ${amount}::numeric`,
      capacity: cap ?? 0,
      updated_at: sql`now()`,
    })
    .where('key', '=', keyOf(month));
  if (cap !== null) update = update.where(sql<boolean>`tokens + ${amount}::numeric <= ${cap}`);
  const row = await update.returning('tokens').executeTakeFirst();
  return row === undefined ? null : Number(row.tokens);
}

export async function correct(trx: TenantDb, month: string, change: number): Promise<void> {
  await trx
    .updateTable('rate_buckets')
    .set({ tokens: sql`tokens + ${change}::numeric`, updated_at: sql`now()` })
    .where('key', '=', keyOf(Temporal.PlainDate.from(month)))
    .execute();
}

export async function spentIn(trx: TenantDb, month: Temporal.PlainDate): Promise<number> {
  const row = await trx
    .selectFrom('rate_buckets')
    .select('tokens')
    .where('key', '=', keyOf(month))
    .executeTakeFirst();
  return Number(row?.tokens ?? 0);
}
