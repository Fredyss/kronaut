import { randomBytes } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { constantTimeEqual, TOKEN_PREFIX } from '../../../base/crypto/crypto.ts';
import {
  bindingOf,
  issueToken,
  SIGNED_TOKEN_MAX_LENGTH,
  verifyToken,
} from '../one-time-tokens/signed-token.ts';
import { accountBinding, type LockedAccount } from './account.ts';
import { base32, RFC_4648 } from './base32.ts';

const SETUP = { prefix: TOKEN_PREFIX.totpSetup, ttlSeconds: 10 * 60 } as const;
const SEED_BYTES = 20;
const SEED = /^[A-Za-z0-9_-]{27}$/;

export const SETUP_MAX_LENGTH = SIGNED_TOKEN_MAX_LENGTH + 32;

// What allowed the setup to start: password and code, or the 15-minute right of the session.
export type Ground = 'proof' | 'right';

export interface PendingOf {
  readonly account: LockedAccount;
  readonly sessionId: string;
  readonly now: Temporal.Instant;
}

export interface StartedSetup {
  readonly secret: string;
  readonly setup: string;
}

async function setupBinding(
  trx: TenantDb,
  { account, sessionId }: PendingOf,
  { ground, seed }: { readonly ground: Ground; readonly seed: string },
): Promise<Buffer> {
  const state = (await accountBinding(trx, account)).toString('hex');
  return bindingOf([state, sessionId, ground, seed].join('|'));
}

export async function startSetup(
  trx: TenantDb,
  key: Uint8Array,
  of: PendingOf,
  ground: Ground,
): Promise<StartedSetup> {
  const bytes = randomBytes(SEED_BYTES);
  const seed = bytes.toString('base64url');
  const binding = await setupBinding(trx, of, { ground, seed });
  const token = issueToken(SETUP, key, { userId: of.account.userId, binding, now: of.now });
  return { secret: base32(bytes, RFC_4648), setup: `${token}.${seed}` };
}

export async function readSetup(
  trx: TenantDb,
  key: Uint8Array,
  of: PendingOf,
  setup: string,
): Promise<{ readonly seed: Buffer; readonly ground: Ground } | null> {
  const [token = '', seed = '', ...rest] = setup.split('.');
  if (rest.length > 0 || !SEED.test(seed)) return null;
  const verified = verifyToken(SETUP, key, token, of.now);
  if (verified === null || verified.userId !== of.account.userId) return null;
  for (const ground of ['proof', 'right'] as const) {
    if (constantTimeEqual(await setupBinding(trx, of, { ground, seed }), verified.binding)) {
      return { seed: Buffer.from(seed, 'base64url'), ground };
    }
  }
  return null;
}
