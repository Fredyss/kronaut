import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { hmacToken } from '../../base/crypto/crypto.ts';
import { ipSubject } from '../../base/http/rate-limit/client-ip.ts';

export interface LoginAttempt {
  readonly email: string;
  readonly clientIp: string | null;
}

export type Counted =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly retryAfterSeconds: number };

interface Limit {
  readonly firstWait: number;
  readonly windowSeconds: number;
  readonly slides: boolean;
}

interface Counter {
  readonly key: string;
  readonly limit: Limit;
}

interface Held extends Counter {
  readonly count: number;
  readonly waitSeconds: number;
}

export const PAIR_LIMIT: Limit = { firstWait: 5, windowSeconds: 24 * 60 * 60, slides: true };
export const ACCOUNT_LIMIT: Limit = { firstWait: 100, windowSeconds: 60 * 60, slides: false };

const MAX_WAIT_SECONDS = 60;
const KEY_HEX = 32;

export function waitAfter({ firstWait }: Pick<Limit, 'firstWait'>, count: number): number {
  return count < firstWait ? 0 : Math.min(MAX_WAIT_SECONDS, 2 ** (count - firstWait + 1));
}

function counterKey(key: Uint8Array, kind: 'pair' | 'account', subject: string): string {
  const digest = hmacToken(key, `${kind}|${subject}`).toString('hex');
  return `endpoint:login:${kind}:${digest.slice(0, KEY_HEX)}`;
}

// Always pair first, so two attempts on one account can't deadlock.
function countersOf(key: Uint8Array, { email, clientIp }: LoginAttempt): Counter[] {
  const account = { key: counterKey(key, 'account', email), limit: ACCOUNT_LIMIT };
  if (clientIp === null) return [account];
  const subject = `${ipSubject(clientIp)}|${email}`;
  return [{ key: counterKey(key, 'pair', subject), limit: PAIR_LIMIT }, account];
}

// The upsert changes nothing, but it locks the row, so parallel guesses are counted one by one. The clock
// is read after the lock is granted: now() is the transaction start and may be older than the wait itself.
async function hold(trx: TenantDb, counter: Counter): Promise<Held> {
  const { key, limit } = counter;
  const result = await sql<{ count: string; wait: string }>`
    insert into rate_buckets as b (key, kind, capacity, tokens, window_start, window_secs)
    values (${key}, 'window_quota', ${limit.firstWait}, 0, now(), ${limit.windowSeconds})
    on conflict (key) do update set capacity = excluded.capacity, window_secs = excluded.window_secs
    returning
      case when b.window_start + make_interval(secs => b.window_secs) <= clock_timestamp()
           then 0 else b.tokens end as count,
      coalesce(greatest(0, ceil(extract(epoch from b.blocked_until - clock_timestamp()))), 0) as wait
  `.execute(trx);
  const row = result.rows[0];
  return { ...counter, count: Number(row?.count ?? 0), waitSeconds: Number(row?.wait ?? 0) };
}

async function raise(trx: TenantDb, { key, limit, count }: Held): Promise<void> {
  const wait = waitAfter(limit, count + 1);
  const restarts = limit.slides || count === 0;
  await sql`
    update rate_buckets set
      tokens = ${count + 1},
      window_start = case when ${restarts} then clock_timestamp() else window_start end,
      blocked_until = case when ${wait} > 0
        then clock_timestamp() + make_interval(secs => ${wait}) end
    where key = ${key}
  `.execute(trx);
}

export async function countAttempt(
  trx: TenantDb,
  key: Uint8Array,
  attempt: LoginAttempt,
): Promise<Counted> {
  const held: Held[] = [];
  for (const counter of countersOf(key, attempt)) held.push(await hold(trx, counter));
  const retryAfterSeconds = Math.max(...held.map((counter) => counter.waitSeconds));
  if (retryAfterSeconds > 0) return { allowed: false, retryAfterSeconds };
  for (const counter of held) await raise(trx, counter);
  return { allowed: true };
}

export async function clearAttempts(
  trx: TenantDb,
  key: Uint8Array,
  attempt: LoginAttempt,
): Promise<void> {
  for (const counter of countersOf(key, attempt)) {
    await sql`
      update rate_buckets set tokens = 0, blocked_until = null where key = ${counter.key}
    `.execute(trx);
  }
}
