import type { TenantDb } from '@kronaut/db';
import type { RequestContext, SessionInfo } from '../../../base/http/request.ts';
import { underLock } from '../events.ts';
import { oneProofAtATime, readProof, type SentProof } from '../proof.ts';
import { actorOf, beforeLock, lockForSession, refuseProof } from '../reauth.ts';
import type { AuthDeps } from '../routes.ts';
import type { Factors, LockedAccount } from './account.ts';
import { proofError, type Refusal } from './proof-error.ts';

interface Wanted {
  readonly session: SessionInfo;
  readonly body: SentProof;
  // Throws when there is nothing to change. Asked before the line of proofs, and again under the lock.
  readonly mustExist: (trx: TenantDb, factors: Factors) => Promise<void>;
}

type Change<T> = (trx: TenantDb, ctx: RequestContext, account: LockedAccount) => Promise<T>;

export async function provenChange<T>(
  deps: AuthDeps,
  arrived: RequestContext,
  { session, body, mustExist }: Wanted,
  change: Change<T>,
): Promise<T> {
  const proof = await readProof(deps, arrived, session, body);
  await beforeLock(deps, session, mustExist);
  const result = await oneProofAtATime(session.userId, () =>
    deps.db.withActor(
      actorOf(session),
      async (trx): Promise<{ readonly refusal: Refusal } | { readonly done: T }> => {
        const account = await lockForSession(trx, deps, session);
        const ctx = underLock(deps, arrived);
        await mustExist(trx, account);
        const refusal = await refuseProof(trx, ctx, deps, { account, session, proof });
        return refusal === null ? { done: await change(trx, ctx, account) } : { refusal };
      },
    ),
  );
  if ('refusal' in result) throw proofError(result.refusal);
  return result.done;
}
