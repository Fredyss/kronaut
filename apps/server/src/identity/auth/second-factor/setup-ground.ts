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
import { proofError, type Refusal } from './proof-error.ts';
import { setupRightUntil } from './state.ts';

// What allowed a setup to start: a proof, or the 15-minute right of the session.
export type Ground = 'proof' | 'right';

async function groundFor(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  wanted: { readonly account: LockedAccount; readonly session: SessionInfo; readonly proof: Proof },
): Promise<Ground | Refusal> {
  const { account, session, proof } = wanted;
  const hasFactor = account.secondFactor !== 'none';
  const until = await setupRightUntil(trx, session.sessionId, { hasFactor, now: ctx.now });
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
  return (await refuseProof(trx, ctx, deps, wanted)) ?? 'proof';
}

type Begin<T> = (
  trx: TenantDb,
  ctx: RequestContext,
  of: { readonly account: LockedAccount; readonly ground: Ground },
) => Promise<T>;

interface Wanted {
  readonly session: SessionInfo;
  readonly body: SentProof;
  // Throws when there is no room for another. Asked before the line of proofs, and again under the lock.
  readonly mayStart?: (factors: Factors) => void;
}

// Runs `begin` under the lock once the session may set up another way to sign in.
export async function startOnGround<T>(
  deps: AuthDeps,
  arrived: RequestContext,
  { session, body, mayStart = () => undefined }: Wanted,
  begin: Begin<T>,
): Promise<T> {
  const sent = await readProof(deps, arrived, session, body);
  const factors = await beforeLock(deps, session, async (_trx, found) => found);
  mayStart(factors);
  // Without a second factor nothing sent is checked: the right alone decides.
  const proof = factors.secondFactor === 'none' ? NO_PROOF : sent;
  const run = () =>
    deps.db.withActor(
      actorOf(session),
      async (trx): Promise<{ readonly refusal: Refusal } | { readonly begun: T }> => {
        const account = await lockForSession(trx, deps, session);
        const ctx = underLock(deps, arrived);
        mayStart(account);
        const ground = await groundFor(trx, ctx, deps, { account, session, proof });
        if (typeof ground !== 'string') return { refusal: ground };
        return { begun: await begin(trx, ctx, { account, ground }) };
      },
    );
  const result = await (isGiven(proof) ? oneProofAtATime(session.userId, run) : run());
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
