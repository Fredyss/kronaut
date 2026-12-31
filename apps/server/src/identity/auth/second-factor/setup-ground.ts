import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext, SessionInfo } from '../../../base/http/request.ts';
import { underLock } from '../events.ts';
import {
  isGiven,
  NO_PROOF,
  oneProofAtATime,
  type Proof,
  readProof,
  type SentProof,
} from '../proof.ts';
import { actorOf, beforeLock, lockForSession, refuseProof } from '../reauth.ts';
import type { AuthDeps } from '../routes.ts';
import type { Factors, LockedAccount } from './account.ts';
import { askInLine } from './checked-code.ts';
import { proofError, type Refusal } from './proof-error.ts';
import { setupRightUntil } from './state.ts';

// What allowed a setup to start: a proof, or the 15-minute right of the session.
export type Ground = 'proof' | 'right';

interface Asked {
  readonly session: SessionInfo;
  readonly proof: Proof;
}

// The right alone, or null when a proof has to decide. Throws when neither is there, which counts as no failure.
async function groundByRight(
  trx: TenantDb,
  { now }: Pick<RequestContext, 'now'>,
  { secondFactor }: Factors,
  { session, proof }: Asked,
): Promise<Ground | null> {
  const hasFactor = secondFactor !== 'none';
  const until = await setupRightUntil(trx, session.sessionId, { hasFactor, now });
  const given = isGiven(proof);
  if (until !== null && !(hasFactor && given)) return 'right';
  if (!hasFactor) {
    throw new HttpError('forbidden', 'Setting up a second factor needs a setup link.', {
      details: [{ path: 'authorization', code: 'setup_link_needed' }],
    });
  }
  if (!given) {
    throw new HttpError('unprocessable', 'Confirm with a passkey, or with password and code.', {
      details: [{ path: 'body', code: 'proof_needed' }],
    });
  }
  return null;
}

type Begin<P, T> = (
  trx: TenantDb,
  ctx: RequestContext,
  of: { readonly account: LockedAccount; readonly ground: Ground; readonly prepared: P },
) => Promise<T>;

interface Wanted<P> {
  readonly session: SessionInfo;
  readonly body: SentProof;
  // Throws when there is no room for another. Asked before the line of proofs, and again under the lock.
  readonly mayStart?: (factors: Factors) => void;
  // What can't wait for the lock. When it throws, no proof is used up and nothing is counted.
  readonly prepare: () => Promise<P>;
  readonly asksBroker: boolean;
}

// Runs `begin` under the lock once the session may set up another way to sign in.
export async function startOnGround<P, T>(
  deps: AuthDeps,
  arrived: RequestContext,
  { session, body, mayStart = () => undefined, prepare, asksBroker }: Wanted<P>,
  begin: Begin<P, T>,
): Promise<T> {
  const sent = await readProof(deps, arrived, session, body);
  const proof = await beforeLock(deps, session, async (trx, factors) => {
    mayStart(factors);
    // Without a second factor nothing sent is checked: the right alone decides.
    const judged = factors.secondFactor === 'none' ? NO_PROOF : sent;
    await groundByRight(trx, arrived, factors, { session, proof: judged });
    return judged;
  });
  const judge = (prepared: P) =>
    deps.db.withActor(
      actorOf(session),
      async (trx): Promise<{ readonly refusal: Refusal } | { readonly begun: T }> => {
        const account = await lockForSession(trx, deps, session);
        const ctx = underLock(deps, arrived);
        mayStart(account);
        const right = await groundByRight(trx, ctx, account, { session, proof });
        const refusal =
          right === null ? await refuseProof(trx, ctx, deps, { account, session, proof }) : null;
        if (refusal !== null) return { refusal };
        return { begun: await begin(trx, ctx, { account, ground: right ?? 'proof', prepared }) };
      },
    );
  const settle = async () => {
    const prepared = await prepare();
    return isGiven(proof)
      ? await oneProofAtATime(session.userId, () => judge(prepared))
      : await judge(prepared);
  };
  // The session waits in its own line while the broker works, and joins the line of the person's proofs only to be
  // judged: a broker that hangs would otherwise keep the person's other sessions out, with nothing counted.
  const result = await (asksBroker ? askInLine(session.sessionId, settle) : settle());
  if ('refusal' in result) throw proofError(result.refusal);
  return result.begun;
}

export async function groundHolds(
  trx: TenantDb,
  { sessionId }: SessionInfo,
  { now }: RequestContext,
  { account, ground }: { readonly account: LockedAccount; readonly ground: Ground },
): Promise<boolean> {
  const hasFactor = account.secondFactor !== 'none';
  if (ground === 'proof') return hasFactor;
  return (await setupRightUntil(trx, sessionId, { hasFactor, now })) !== null;
}
