import { askBroker } from '../../../base/broker/ask.ts';
import type { BrokerClient } from '../../../base/broker/client.ts';
import { HttpError } from '../../../base/http/errors.ts';
import type { HttpDeps } from '../../../base/http/pipeline/kernel.ts';
import { createWaitingLines } from '../../../base/http/waiting-lines.ts';
import { type LockedAccount, readSeedId } from './account.ts';

const MAX_WAITING = 4;
const RETRY_AFTER_SECONDS = 5;

export const WAITING_LINE = {
  maxWaiting: MAX_WAITING,
  refusal: () =>
    new HttpError('rate_limited', 'Too many requests. Try again later.', {
      retryAfterSeconds: RETRY_AFTER_SECONDS,
    }),
};

// The broker's connections are shared with publishing, so one session, or one person signing in, asks it one thing at a
// time. A session has a line of its own: it could keep the person's other sessions out for free.
export const askInLine = createWaitingLines(WAITING_LINE);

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
  { userId, line }: { readonly userId: string; readonly line: string },
  code: string,
): Promise<CheckedCode | null> {
  const seedId = await db.withActor({ kind: 'user', id: userId }, (trx) => readSeedId(trx, userId));
  if (seedId === null) return null;
  const ask = () => askBroker(broker, 'totp.check', { userId, seedId, code });
  const { step } = await askInLine(line, ask);
  return { seedId, step };
}

// The app was set up, replaced, removed or switched on or off between the check and the lock. The code then counts for
// nothing.
export function appChanged({ app, seedId }: LockedAccount, checked: CheckedCode | null): boolean {
  return (checked?.seedId ?? null) !== (app === 'on' ? seedId : null);
}
