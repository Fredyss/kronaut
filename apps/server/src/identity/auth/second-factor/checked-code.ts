import { askBroker } from '../../../base/broker/ask.ts';
import type { BrokerClient } from '../../../base/broker/client.ts';
import type { HttpDeps } from '../../../base/http/pipeline/kernel.ts';
import { type LockedAccount, readSeedId } from './account.ts';

export interface CheckDeps extends Pick<HttpDeps, 'db'> {
  readonly broker: BrokerClient;
}

// What the broker found for a code of the secret `seedId`: the time step it belongs to, or none.
export interface CheckedCode {
  readonly seedId: string;
  readonly step: number | null;
}

// The broker is asked before the account is locked, and before anything is counted: when it doesn't answer, nothing has
// happened. Null when the account has no app whose code could count.
export async function checkCode(
  { db, broker }: CheckDeps,
  userId: string,
  code: string,
): Promise<CheckedCode | null> {
  const seedId = await db.withActor({ kind: 'user', id: userId }, (trx) => readSeedId(trx, userId));
  if (seedId === null) return null;
  const { step } = await askBroker(broker, 'totp.check', { userId, seedId, code });
  return { seedId, step };
}

// The app was set up, replaced or switched on again between the check and the lock. The code then counts for nothing.
export function appChanged({ app, seedId }: LockedAccount, checked: CheckedCode | null): boolean {
  return app === 'on' && checked?.seedId !== seedId;
}
