import type { TenantDb } from '@kronaut/db';
import type { SealedTotpSeed } from '../../../infrastructure/credentials/totp-seed.ts';
import { restoreMark } from '../one-time-tokens/restore-mark.ts';
import { bindingOf } from '../one-time-tokens/signed-token.ts';
import { countPasskeys } from '../passkeys/passkey-store.ts';

export type CodeKind = 'totp' | 'recovery_code';

export interface CodeCount {
  readonly failures: number;
  readonly off: boolean;
}

export type AppState = 'on' | 'off' | 'none';

interface Passkeys {
  readonly counting: number;
  readonly stale: number;
}

export interface LockedAccount {
  readonly userId: string;
  readonly passwordHash: string | null;
  readonly secondFactor: 'working' | 'stuck' | 'none';
  readonly app: AppState;
  readonly passkeys: Passkeys;
  readonly seed: SealedTotpSeed | null;
  readonly lastStep: number | null;
  readonly counts: Readonly<Record<CodeKind, CodeCount>>;
}

export type Factors = Pick<LockedAccount, 'app' | 'passkeys' | 'secondFactor'>;

const FACTOR_EVENTS = [
  'user.second_factor_added',
  'user.second_factor_replaced',
  'user.second_factor_removed',
  'cli.second_factor_cleared',
];

// The one place that says whether an account has a second factor. A stuck one opens nothing by itself, but it still
// keeps the password alone from doing so.
export function secondFactorOf(
  app: AppState,
  { counting, stale }: Passkeys,
): LockedAccount['secondFactor'] {
  if (app === 'on' || counting > 0) return 'working';
  return app === 'off' || stale > 0 ? 'stuck' : 'none';
}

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

// Always before any session row, so a sign-in, a confirmation and an operator's clear can't deadlock.
export async function lockAccount(
  trx: TenantDb,
  userId: string,
  rpId: string,
): Promise<LockedAccount | null> {
  const row = await readLocked(trx, userId);
  if (row === undefined) return null;
  const passkeys = await countPasskeys(trx, userId, rpId);
  const seed = sealedSeed(row);
  const app = seed === null ? 'none' : row.totp_off_at === null ? 'on' : 'off';
  return {
    userId,
    passwordHash: row.password_hash,
    secondFactor: secondFactorOf(app, passkeys),
    ...{ app, passkeys, seed },
    lastStep: row.totp_last_step === null ? null : Number(row.totp_last_step),
    counts: {
      totp: { failures: row.totp_failures, off: row.totp_off_at !== null },
      recovery_code: { failures: row.recovery_failures, off: row.recovery_off_at !== null },
    },
  };
}

async function readAppState(trx: TenantDb, userId: string): Promise<AppState> {
  const user = await trx
    .selectFrom('users')
    .select(['totp_kek_version', 'totp_off_at'])
    .where('id', '=', userId)
    .executeTakeFirst();
  if (user === undefined || user.totp_kek_version === null) return 'none';
  return user.totp_off_at === null ? 'on' : 'off';
}

export async function readFactors(trx: TenantDb, userId: string, rpId: string): Promise<Factors> {
  const app = await readAppState(trx, userId);
  const passkeys = await countPasskeys(trx, userId, rpId);
  return { app, passkeys, secondFactor: secondFactorOf(app, passkeys) };
}

// The newest event has the highest id: uuidv7() reads the clock on insert, under the lock on the user's row.
export async function accountBinding(
  trx: TenantDb,
  account: Pick<LockedAccount, 'userId' | 'passwordHash'>,
): Promise<Buffer> {
  const event = await trx
    .selectFrom('security_events')
    .select('id')
    .where('user_id', '=', account.userId)
    .where('kind', 'in', FACTOR_EVENTS)
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
  return bindingOf(`${account.passwordHash ?? ''}|${event?.id ?? ''}|${await restoreMark(trx)}`);
}
