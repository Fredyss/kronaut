import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { hmacToken } from '../../../base/crypto/crypto.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { enqueueSecurityNotice } from '../../../infrastructure/jobs/security-notice-jobs.ts';
import { recordEvent } from '../events.ts';
import { waitAfter } from '../login-attempts.ts';
import type { CodeKind, LockedAccount } from './account.ts';

const FIRST_WAIT = 5;
const SWITCH_OFF = 100;
const WINDOW_SECONDS = 60 * 60;
const KEY_HEX = 32;

const COLUMNS = {
  totp: { failures: 'totp_failures', off: 'totp_off_at' },
  recovery_code: { failures: 'recovery_failures', off: 'recovery_off_at' },
} as const;

function waitKey(key: Uint8Array, kind: CodeKind, userId: string): string {
  const digest = hmacToken(key, `code|${kind}|${userId}`).toString('hex');
  return `endpoint:login:code:${kind}:${digest.slice(0, KEY_HEX)}`;
}

export async function codeWait(
  trx: TenantDb,
  key: Uint8Array,
  kind: CodeKind,
  userId: string,
): Promise<number> {
  const result = await sql<{ wait: string }>`
    select coalesce(greatest(0, ceil(extract(epoch from blocked_until - clock_timestamp()))), 0) as wait
      from rate_buckets where key = ${waitKey(key, kind, userId)}
  `.execute(trx);
  return Number(result.rows[0]?.wait ?? 0);
}

async function startWait(trx: TenantDb, key: string, seconds: number): Promise<void> {
  await sql`
    insert into rate_buckets (key, kind, capacity, tokens, window_start, window_secs, blocked_until)
    values (${key}, 'window_quota', ${FIRST_WAIT}, 0, now(), ${WINDOW_SECONDS},
            clock_timestamp() + make_interval(secs => ${seconds}))
    on conflict (key) do update
      set blocked_until = excluded.blocked_until, window_start = excluded.window_start
  `.execute(trx);
}

export async function countWrongCode(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
  { account, kind }: { readonly account: LockedAccount; readonly kind: CodeKind },
): Promise<void> {
  const { userId } = account;
  const count = account.counts[kind].failures + 1;
  const { failures, off } = COLUMNS[kind];
  await trx
    .updateTable('users')
    .set({ [failures]: count, ...(count >= SWITCH_OFF ? { [off]: toDate(ctx.now) } : {}) })
    .where('id', '=', userId)
    .execute();
  await recordEvent(trx, ctx, { kind: 'auth.code_failed', userId, detail: { method: kind } });
  const wait = waitAfter({ firstWait: FIRST_WAIT }, count);
  if (wait > 0) await startWait(trx, waitKey(key, kind, userId), wait);
  const queuedAt = ctx.now.toString();
  if (count === FIRST_WAIT) {
    await enqueueSecurityNotice(trx, { userId, notice: 'wrong_codes', queuedAt });
  }
  if (count === SWITCH_OFF) {
    await enqueueSecurityNotice(trx, { userId, notice: 'codes_switched_off', queuedAt });
  }
}

export async function clearWrongCodes(
  trx: TenantDb,
  key: Uint8Array,
  userId: string,
  kinds: readonly CodeKind[],
): Promise<void> {
  const clean = kinds.flatMap((kind): [string, number | null][] => [
    [COLUMNS[kind].failures, 0],
    [COLUMNS[kind].off, null],
  ]);
  await trx.updateTable('users').set(Object.fromEntries(clean)).where('id', '=', userId).execute();
  const waits = kinds.map((kind) => waitKey(key, kind, userId));
  await sql`update rate_buckets set blocked_until = null where key = any(${waits})`.execute(trx);
}
