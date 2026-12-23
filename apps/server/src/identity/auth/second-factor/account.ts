import type { TenantDb } from '@kronaut/db';
import type { SealedTotpSeed } from '../../../infrastructure/credentials/totp-seed.ts';
import { bindingOf } from '../signed-token.ts';

export type CodeKind = 'totp' | 'recovery_code';

export interface CodeCount {
  readonly failures: number;
  readonly off: boolean;
}

export interface LockedAccount {
  readonly userId: string;
  readonly passwordHash: string | null;
  readonly seed: SealedTotpSeed | null;
  readonly lastStep: number | null;
  readonly counts: Readonly<Record<CodeKind, CodeCount>>;
}

const FACTOR_EVENTS = [
  'user.second_factor_added',
  'user.second_factor_replaced',
  'user.second_factor_removed',
  'cli.second_factor_cleared',
];

function readLocked(trx: TenantDb, userId: string) {
  return trx
    .selectFrom('users')
    .select(['password_hash', 'totp_secret_ciphertext', 'totp_nonce', 'totp_wrapped_dek'])
    .select(['totp_kek_version', 'totp_last_step', 'totp_failures', 'recovery_failures'])
    .select(['totp_off_at', 'recovery_off_at'])
    .where('id', '=', userId)
    .where('erased_at', 'is', null)
    .forNoKeyUpdate()
    .executeTakeFirst();
}

type UserRow = NonNullable<Awaited<ReturnType<typeof readLocked>>>;

function sealedSeed(row: UserRow): SealedTotpSeed | null {
  const { totp_secret_ciphertext: ciphertext, totp_nonce: nonce } = row;
  const { totp_wrapped_dek: wrappedDek, totp_kek_version: kekVersion } = row;
  if (ciphertext === null || nonce === null || wrappedDek === null || kekVersion === null) {
    return null;
  }
  return { ciphertext, nonce, wrappedDek, kekVersion };
}

export async function readTotpState(trx: TenantDb, userId: string): Promise<'on' | 'off' | 'none'> {
  const row = await trx
    .selectFrom('users')
    .select(['totp_kek_version', 'totp_off_at'])
    .where('id', '=', userId)
    .executeTakeFirst();
  if (row === undefined || row.totp_kek_version === null) return 'none';
  return row.totp_off_at === null ? 'on' : 'off';
}

// Always before any session row, so a sign-in, a confirmation and an operator's clear can't deadlock.
export async function lockAccount(trx: TenantDb, userId: string): Promise<LockedAccount | null> {
  const row = await readLocked(trx, userId);
  if (row === undefined) return null;
  return {
    userId,
    passwordHash: row.password_hash,
    seed: sealedSeed(row),
    lastStep: row.totp_last_step === null ? null : Number(row.totp_last_step),
    counts: {
      totp: { failures: row.totp_failures, off: row.totp_off_at !== null },
      recovery_code: { failures: row.recovery_failures, off: row.recovery_off_at !== null },
    },
  };
}

// The newest event has the highest id: uuidv7() reads the clock on insert, under the lock on the user's row.
export async function accountBinding(trx: TenantDb, account: LockedAccount): Promise<Buffer> {
  const event = await trx
    .selectFrom('security_events')
    .select('id')
    .where('user_id', '=', account.userId)
    .where('kind', 'in', FACTOR_EVENTS)
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
  return bindingOf(`${account.passwordHash ?? ''}|${event?.id ?? ''}`);
}
