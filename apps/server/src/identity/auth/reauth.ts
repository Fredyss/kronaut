import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION, toDate } from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { stopWrites } from '../../base/http/caller/write-lock.ts';
import { HttpError } from '../../base/http/errors.ts';
import {
  type BoundRoute,
  bindRoute,
  type RequestContext,
  type SessionInfo,
} from '../../base/http/request.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { recordEvent, requireSession, underLock } from './events.ts';
import { SESSION_INVALID } from './profile.ts';
import { oneProofAtATime, type Proof, readProof, verifyProof, wrongProof } from './proof.ts';
import { ProofBody } from './proof-body.ts';
import { revokeSession } from './revoke-sessions.ts';
import type { AuthDeps } from './routes.ts';
import {
  type Factors,
  type LockedAccount,
  lockAccount,
  readFactors,
} from './second-factor/account.ts';
import {
  LOCKED_OUT,
  PASSKEY_REFUSED,
  proofError,
  type Refusal,
} from './second-factor/proof-error.ts';

export const REAUTH_MAX_FAILURES = 5;

const reauthenticateRoute = defineRoute({
  id: 'auth.reauthenticate',
  method: 'POST',
  path: '/v1/auth/reauthenticate',
  auth: 'session',
  action: SELF_ACTION,
  body: ProofBody,
  response: z.object({ reauthenticatedAt: z.iso.datetime() }),
  idempotency: false,
  summary: 'Confirm who I am in the current session',
  description:
    "Refreshes the session's re-authentication time, which approving needs within the last 12 h. Takes `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`, or `password`. An account with a second factor needs `code` beside the password, the current code of its authenticator app; a recovery code isn't accepted. A refused passkey is 422 at `body.passkey` with `passkey_refused` and doesn't count as a failure. A wrong code answers like a wrong password. The session token stays the same. Five failures since the last confirmation revoke the session. Password checks of one person run one after another; with 4 waiting, the next gets 429 with `Retry-After`. While codes cannot be checked, one gets 503 `unavailable` and counts nowhere; 409 `conflict` says that the authenticator app has just changed.",
  tags: ['auth'],
});

type FailureReason = 'invalid_credentials' | 'password_change' | 'invalid_code';

export function actorOf(session: SessionInfo): Actor {
  return { kind: 'user', id: session.userId };
}

async function failuresSinceReauth(trx: TenantDb, session: SessionInfo): Promise<number> {
  const { n } = await trx
    .selectFrom('security_events')
    .select((eb) => eb.fn.countAll<string>().as('n'))
    .where('user_id', '=', session.userId)
    .where('kind', '=', 'auth.reauth_failed')
    .where(sql<string>`detail->>'session'`, '=', session.sessionId)
    .where('occurred_at', '>', (eb) =>
      eb.selectFrom('sessions').select('reauthenticated_at').where('id', '=', session.sessionId),
    )
    .executeTakeFirstOrThrow();
  return Number(n);
}

type Outcome =
  | { readonly kind: 'confirmed'; readonly at: Date }
  | { readonly kind: 'refused'; readonly refusal: Refusal };

async function recordFailure(
  trx: TenantDb,
  ctx: RequestContext,
  session: SessionInfo,
  reason: FailureReason,
): Promise<boolean> {
  await recordEvent(trx, ctx, {
    kind: 'auth.reauth_failed',
    userId: session.userId,
    detail: { session: session.sessionId, reason },
  });
  if ((await failuresSinceReauth(trx, session)) < REAUTH_MAX_FAILURES) return false;
  await revokeSession(trx, session);
  return true;
}

export async function markReauthenticated(
  trx: TenantDb,
  sessionId: string,
  now: Temporal.Instant,
): Promise<Date> {
  const row = await trx
    .updateTable('sessions')
    .set({ reauthenticated_at: toDate(now) })
    .where('id', '=', sessionId)
    .returning('reauthenticated_at')
    .executeTakeFirstOrThrow();
  return row.reauthenticated_at;
}

async function confirm(
  trx: TenantDb,
  ctx: RequestContext,
  session: SessionInfo,
  method: 'password' | 'totp' | 'passkey',
): Promise<Date> {
  const at = await markReauthenticated(trx, session.sessionId, ctx.now);
  await recordEvent(trx, ctx, {
    kind: 'auth.reauthenticated',
    userId: session.userId,
    detail: { method },
  });
  return at;
}

// Without a lock, so only for what may be answered before the line of proofs. The lock judges it again.
export async function beforeLock<T>(
  deps: AuthDeps,
  session: SessionInfo,
  read: (trx: TenantDb, factors: Factors) => Promise<T>,
): Promise<T> {
  return await deps.db.withActor(actorOf(session), async (trx) =>
    read(trx, await readFactors(trx, session.userId, rpIdOf(deps.publicBaseUrl))),
  );
}

// Holding both rows serialises attempts, so parallel guesses cannot outrun the lockout.
export async function lockForSession(
  trx: TenantDb,
  { publicBaseUrl }: Pick<AuthDeps, 'publicBaseUrl'>,
  session: SessionInfo,
): Promise<LockedAccount> {
  const account = await lockAccount(trx, session.userId, rpIdOf(publicBaseUrl));
  await stopWrites(trx, session.userId);
  const locked = await trx
    .selectFrom('sessions')
    .select('id')
    .where('id', '=', session.sessionId)
    .forUpdate()
    .executeTakeFirst();
  if (account === null || locked === undefined) {
    throw new HttpError('unauthenticated', SESSION_INVALID);
  }
  return account;
}

// The failure is written in the same transaction, so the caller must let it commit before it answers.
export async function refuseProof(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  wanted: {
    readonly account: LockedAccount;
    readonly session: SessionInfo;
    readonly proof: Proof;
    readonly wrongPassword?: FailureReason;
  },
): Promise<Refusal | null> {
  const { account, session, wrongPassword = 'invalid_credentials' } = wanted;
  const failure = await verifyProof(trx, ctx, deps, wanted);
  if (failure === null) return null;
  if (failure === 'passkey') return PASSKEY_REFUSED;
  const reason = failure === 'code' ? 'invalid_code' : wrongPassword;
  const revoked = await recordFailure(trx, ctx, session, reason);
  return { kind: 'typed', message: wrongProof(account), revoked };
}

async function attempt(
  deps: AuthDeps,
  arrived: RequestContext,
  session: SessionInfo,
  proof: Proof,
): Promise<Outcome> {
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    const refusal = await refuseProof(trx, ctx, deps, { account, session, proof });
    if (refusal !== null) return { kind: 'refused', refusal };
    const typed = account.app === 'none' ? 'password' : 'totp';
    const method = proof.kind === 'passkey' ? 'passkey' : typed;
    return { kind: 'confirmed', at: await confirm(trx, ctx, session, method) };
  });
}

export function reauthRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(reauthenticateRoute, async ({ body }, ctx) => {
      const session = requireSession(ctx);
      const proof = await readProof(deps, ctx, session, body);
      const outcome = await oneProofAtATime(session.userId, () =>
        attempt(deps, ctx, session, proof),
      );
      if (outcome.kind === 'refused') {
        const { kind, revoked, message } = outcome.refusal;
        if (kind === 'passkey') throw proofError(outcome.refusal);
        throw new HttpError('unauthenticated', revoked ? LOCKED_OUT : message);
      }
      return { body: { reauthenticatedAt: outcome.at.toISOString() } };
    }),
  ];
}
