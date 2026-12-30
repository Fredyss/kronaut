import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { ChallengeOf } from '../one-time-tokens/passkey-challenge.ts';
import { bindingOf } from '../one-time-tokens/signed-token.ts';
import { accountBinding, type LockedAccount } from '../second-factor/account.ts';
import type { Ground } from '../second-factor/setup-ground.ts';

export type Holder = Pick<LockedAccount, 'userId' | 'passwordHash'>;

interface In {
  readonly sessionId: string;
  readonly now: Temporal.Instant;
}

export async function readHolder(trx: TenantDb, userId: string): Promise<Holder> {
  const row = await trx
    .selectFrom('users')
    .select('password_hash')
    .where('id', '=', userId)
    .executeTakeFirst();
  return { userId, passwordHash: row?.password_hash ?? null };
}

// A password or factor change moves the state on, so it ends every challenge from before it.
async function stateOf(trx: TenantDb, holder: Holder): Promise<string> {
  return (await accountBinding(trx, holder)).toString('hex');
}

export async function confirmChallenge(
  trx: TenantDb,
  holder: Holder,
  { sessionId, now }: In,
): Promise<ChallengeOf> {
  const binding = bindingOf([await stateOf(trx, holder), sessionId].join('|'));
  return { purpose: 'confirm', binding, now };
}

export async function addChallenge(
  trx: TenantDb,
  holder: Holder,
  { sessionId, now, ground }: In & { readonly ground: Ground },
): Promise<ChallengeOf> {
  const binding = bindingOf([await stateOf(trx, holder), sessionId, ground].join('|'));
  return { purpose: 'add', binding, now };
}
