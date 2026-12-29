import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { RequestContext } from '../../../base/http/request.ts';
import type { ReadAnswer } from '../../../infrastructure/passkeys/answer.ts';
import { recordEvent } from '../events.ts';
import { challengeMark } from '../one-time-tokens/passkey-challenge.ts';
import { type FoundPasskey, readPasskey, storeUse } from './passkey-store.ts';

const COUNTER_STUCK = 'auth.passkey_counter';
const PASSKEY_USED = 'auth.passkey_used';
const USED_IN = ['auth.login_succeeded', PASSKEY_USED];

// A device that counts must count up. One that never counts sends zero, and synced copies don't share their counts.
function counterStuck(stored: number, answer: ReadAnswer<FoundPasskey>): boolean {
  if (answer.synced || (stored === 0 && answer.counter === 0)) return false;
  return answer.counter <= stored;
}

async function usedBefore(trx: TenantDb, userId: string, mark: string): Promise<boolean> {
  const used = await trx
    .selectFrom('security_events')
    .select('id')
    .where('user_id', '=', userId)
    .where('kind', 'in', USED_IN)
    .where(sql<string>`detail->>'challenge'`, '=', mark)
    .limit(1)
    .executeTakeFirst();
  return used !== undefined;
}

// Needs the lock on the account. Answers the mark that the caller writes into its event, so the challenge works once;
// null means refused, and then the caller must let the transaction commit.
export async function usePasskey(
  trx: TenantDb,
  ctx: RequestContext,
  rpId: string,
  answer: ReadAnswer<FoundPasskey>,
): Promise<string | null> {
  const { userId, publicKey } = answer.key;
  const mark = challengeMark(answer.challenge);
  if (await usedBefore(trx, userId, mark)) return null;
  const stored = await readPasskey(trx, { userId, credentialId: answer.credentialId, rpId });
  if (stored === null || !stored.publicKey.equals(publicKey)) return null;
  if (stored.synced !== answer.synced) return null;
  if (counterStuck(stored.counter, answer)) {
    await recordEvent(trx, ctx, { kind: COUNTER_STUCK, userId, detail: { passkey: stored.id } });
    return null;
  }
  const counter = Math.max(stored.counter, answer.counter);
  await storeUse(trx, stored.id, { counter, backedUp: answer.backedUp, now: ctx.now });
  return mark;
}

export async function recordPasskeyUsed(
  trx: TenantDb,
  ctx: RequestContext,
  { userId, sessionId, challenge }: Readonly<Record<'userId' | 'sessionId' | 'challenge', string>>,
): Promise<void> {
  const detail = { session: sessionId, challenge };
  await recordEvent(trx, ctx, { kind: PASSKEY_USED, userId, detail });
}
