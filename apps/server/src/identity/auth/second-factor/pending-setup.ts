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
import type { Ground } from './setup-ground.ts';

const SETUP = { prefix: TOKEN_PREFIX.totpSetup, ttlSeconds: 10 * 60 } as const;
const SEED_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const SEED_ID_LENGTH = 36;

export const SETUP_MAX_LENGTH = SIGNED_TOKEN_MAX_LENGTH + 1 + SEED_ID_LENGTH;

export interface PendingOf {
  readonly account: LockedAccount;
  readonly sessionId: string;
}

export interface PendingSetup {
  readonly seedId: string;
  readonly binding: Buffer;
}

async function setupBinding(
  trx: TenantDb,
  { account, sessionId }: PendingOf,
  { ground, seedId }: { readonly ground: Ground; readonly seedId: string },
): Promise<Buffer> {
  const state = (await accountBinding(trx, account)).toString('hex');
  return bindingOf([state, sessionId, ground, seedId].join('|'));
}

export async function issueSetup(
  trx: TenantDb,
  key: Uint8Array,
  of: PendingOf,
  started: {
    readonly ground: Ground;
    readonly seedId: string;
    readonly now: Temporal.Instant;
  },
): Promise<string> {
  const { now, seedId } = started;
  const binding = await setupBinding(trx, of, started);
  const token = issueToken(SETUP, key, { userId: of.account.userId, binding, now });
  return `${token}.${seedId}`;
}

// Says only that the text was signed for this person and hasn't expired. `groundOf` says what it was signed for.
export function readSetup(
  key: Uint8Array,
  { userId, now }: { readonly userId: string; readonly now: Temporal.Instant },
  setup: string,
): PendingSetup | null {
  const [token = '', seedId = '', ...rest] = setup.split('.');
  if (rest.length > 0 || !SEED_ID.test(seedId)) return null;
  const verified = verifyToken(SETUP, key, token, now);
  if (verified === null || verified.userId !== userId) return null;
  return { seedId, binding: verified.binding };
}

// Null when the setup was started in another session, for another secret, or on an account that has changed since.
export async function groundOf(
  trx: TenantDb,
  of: PendingOf,
  { seedId, binding }: PendingSetup,
): Promise<Ground | null> {
  for (const ground of ['proof', 'right'] as const) {
    if (constantTimeEqual(await setupBinding(trx, of, { ground, seedId }), binding)) return ground;
  }
  return null;
}
