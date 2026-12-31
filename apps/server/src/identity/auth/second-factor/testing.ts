import { randomBytes } from 'node:crypto';
import type { Keyring } from '@kronaut/credentials';
import type { Database, TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { sealTotpSeed } from '../../../infrastructure/credentials/totp-seed.ts';
import type { CodeKind } from './account.ts';
import { recoveryCodeHash } from './recovery-code.ts';
import { stepAt, totpCode } from './totp.ts';

const CLI = { kind: 'cli' } as const;
const SEED_BYTES = 20;
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export interface TestFactor {
  readonly seed: Buffer;
  codeAt(now: Temporal.Instant, steps?: number): string;
}

export async function useTestSeed(
  trx: TenantDb,
  keyring: Keyring,
  userId: string,
  seed: Buffer,
): Promise<void> {
  const { id } = await trx
    .insertInto('user_totp_seeds')
    .values({ user_id: userId, ...sealTotpSeed(keyring, userId, seed) })
    .returning('id')
    .executeTakeFirstOrThrow();
  await trx
    .updateTable('users')
    .set({ totp_seed_id: id, totp_last_step: null })
    .where('id', '=', userId)
    .execute();
}

export async function addTestFactor(
  owner: Database,
  keyring: Keyring,
  userId: string,
  event = 'user.second_factor_added',
): Promise<TestFactor> {
  const seed = randomBytes(SEED_BYTES);
  await owner.withActor(CLI, async (trx) => {
    await useTestSeed(trx, keyring, userId, seed);
    await trx.insertInto('security_events').values({ user_id: userId, kind: event }).execute();
  });
  return { seed, codeAt: (now, steps = 0) => totpCode(seed, stepAt(now) + steps) };
}

export async function addTestRecoveryCode(
  owner: Database,
  key: Uint8Array,
  userId: string,
  code: string,
): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .insertInto('user_recovery_codes')
      .values({ user_id: userId, code_hash: recoveryCodeHash(key, userId, code) })
      .execute(),
  );
}

export async function setWrongCodes(
  owner: Database,
  userId: string,
  kind: CodeKind,
  count: number,
): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('users')
      .set(kind === 'totp' ? { totp_failures: count } : { recovery_failures: count })
      .where('id', '=', userId)
      .execute(),
  );
}

export function codeCounts(owner: Database, userId: string) {
  return owner.withActor(CLI, (trx) =>
    trx
      .selectFrom('users')
      .select(['totp_failures', 'recovery_failures'])
      .select((eb) => [
        eb('totp_off_at', 'is not', null).as('totp_off'),
        eb('recovery_off_at', 'is not', null).as('recovery_off'),
      ])
      .where('id', '=', userId)
      .executeTakeFirstOrThrow(),
  );
}

function rfcBase32(secret: string): Buffer {
  const bits = Array.from(secret, (char) => BASE32.indexOf(char).toString(2).padStart(5, '0'));
  const bytes = bits.join('').match(/.{8}/g) ?? [];
  return Buffer.from(bytes.map((byte) => Number.parseInt(byte, 2)));
}

export function codeOfSecret(secret: string, now: Temporal.Instant, steps = 0): string {
  return totpCode(rfcBase32(secret), stepAt(now) + steps);
}
