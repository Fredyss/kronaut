import type { TenantDb } from '@kronaut/db';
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
  readonly seedId: string | null;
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
    .select(['password_hash', 'totp_seed_id', 'totp_last_step'])
    .select(['totp_failures', 'totp_off_at', 'recovery_failures', 'recovery_off_at'])
    .where('id', '=', userId)
    .where('erased_at', 'is', null)
    .forNoKeyUpdate()
    .executeTakeFirst();
}

interface AppRow {
  readonly totp_seed_id: string | null;
  readonly totp_off_at: Date | null;
}

function appStateOf({ totp_seed_id: seedId, totp_off_at: offAt }: AppRow): AppState {
  if (seedId === null) return 'none';
  return offAt === null ? 'on' : 'off';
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
  const app = appStateOf(row);
  return {
    userId,
    passwordHash: row.password_hash,
    secondFactor: secondFactorOf(app, passkeys),
    ...{ app, passkeys, seedId: row.totp_seed_id },
    lastStep: row.totp_last_step === null ? null : Number(row.totp_last_step),
    counts: {
      totp: { failures: row.totp_failures, off: row.totp_off_at !== null },
      recovery_code: { failures: row.recovery_failures, off: row.recovery_off_at !== null },
    },
  };
}

function readAppRow(trx: TenantDb, userId: string): Promise<AppRow | undefined> {
  return trx
    .selectFrom('users')
    .select(['totp_seed_id', 'totp_off_at'])
    .where('id', '=', userId)
    .executeTakeFirst();
}

// Which secret a code belongs to, read without a lock. Null while no code of an app would count.
export async function readSeedId(trx: TenantDb, userId: string): Promise<string | null> {
  const row = await readAppRow(trx, userId);
  return row === undefined || appStateOf(row) !== 'on' ? null : row.totp_seed_id;
}

export async function readFactors(trx: TenantDb, userId: string, rpId: string): Promise<Factors> {
  const row = await readAppRow(trx, userId);
  const app = row === undefined ? 'none' : appStateOf(row);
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

// Without a lock, so only to turn away early what no longer holds.
export async function readBinding(trx: TenantDb, userId: string): Promise<Buffer | null> {
  const row = await trx
    .selectFrom('users')
    .select('password_hash')
    .where('id', '=', userId)
    .where('erased_at', 'is', null)
    .executeTakeFirst();
  return row === undefined
    ? null
    : accountBinding(trx, { userId, passwordHash: row.password_hash });
}
