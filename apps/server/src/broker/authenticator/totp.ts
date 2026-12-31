import { randomBytes } from 'node:crypto';
import type { Keyring } from '@kronaut/credentials';
import type { Database } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { base32, RFC_4648 } from '../../identity/auth/second-factor/base32.ts';
import { matchingStep } from '../../identity/auth/second-factor/totp.ts';
import { openTotpSeed, sealTotpSeed } from '../../infrastructure/credentials/totp-seed.ts';

const SEED_BYTES = 20;

export interface AuthenticatorDeps {
  readonly db: Database;
  readonly keyring: Keyring;
  readonly now: () => Temporal.Instant;
}

// The new secret counts only once the app has named it as the person's own.
export async function startTotp(
  { db, keyring }: AuthenticatorDeps,
  { userId }: BrokerInput<'totp.start'>,
): Promise<BrokerAnswer<'totp.start'>> {
  const seed = randomBytes(SEED_BYTES);
  const { id } = await db.withActor({ kind: 'user', id: userId }, (trx) =>
    trx
      .insertInto('user_totp_seeds')
      .values({ user_id: userId, ...sealTotpSeed(keyring, userId, seed) })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  const secret = base32(seed, RFC_4648);
  seed.fill(0);
  return { seedId: id, secret };
}

// Whether the secret is the one in use, and whether the step was used before, is judged by the app under its lock.
export async function checkTotp(
  { db, keyring, now }: AuthenticatorDeps,
  { userId, seedId, code }: BrokerInput<'totp.check'>,
): Promise<BrokerAnswer<'totp.check'>> {
  const sealed = await db.withActor({ kind: 'user', id: userId }, (trx) =>
    trx
      .selectFrom('user_totp_seeds')
      .select(['ciphertext', 'nonce', 'wrapped_dek', 'kek_version'])
      .where('user_id', '=', userId)
      .where('id', '=', seedId)
      .executeTakeFirst(),
  );
  if (sealed === undefined) return { step: null };
  const seed = openTotpSeed(keyring, userId, sealed);
  const step = matchingStep(seed, { code, now: now() });
  seed.fill(0);
  return { step };
}
