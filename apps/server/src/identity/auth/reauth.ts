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
import { oneProofAtATime, type Proof, SessionCode, verifyProof, wrongProof } from './proof.ts';
import { revokeSession } from './revoke-sessions.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from './routes.ts';
import { type LockedAccount, lockAccount } from './second-factor/account.ts';

export const REAUTH_MAX_FAILURES = 5;

export const LOCKED_OUT = 'Too many failed attempts: sign in again.';

const reauthenticateRoute = defineRoute({
  id: 'auth.reauthenticate',
  method: 'POST',
  path: '/v1/auth/reauthenticate',
  auth: 'session',
  action: SELF_ACTION,
  body: z.object({
    password: z.string().min(1).max(LOGIN_PASSWORD_MAX_LENGTH),
    code: SessionCode,
  }),
  response: z.object({ reauthenticatedAt: z.iso.datetime() }),
  idempotency: false,
  summary: 'Confirm the password for the current session',
  description:
    "Refreshes the session's re-authentication time, which approving needs within the last 12 h. An account with a second factor also needs `code`, the current code of its authenticator app; a recovery code isn't accepted. A wrong code answers like a wrong password. The session token stays the same. Five failures since the last confirmation revoke the session. Password checks of one person run one after another; with 4 waiting, the next gets 429 with `Retry-After`.",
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

export async function recordFailure(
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
  method: 'password' | 'totp',
): Promise<Date> {
  const at = await markReauthenticated(trx, session.sessionId, ctx.now);
  await recordEvent(trx, ctx, {
    kind: 'auth.reauthenticated',
    userId: session.userId,
    detail: { method },
  });
  return at;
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

export interface Refusal {
  readonly message: string;
  readonly revoked: boolean;
}

// The failure is written in the same transaction, so the caller must let it commit before it answers.
export async function refuseProof(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  wanted: { readonly account: LockedAccount; readonly session: SessionInfo; readonly proof: Proof },
): Promise<Refusal | null> {
  const { account, session, proof } = wanted;
  const failure = await verifyProof(trx, ctx, deps, { account, proof });
  if (failure === null) return null;
  const reason = failure === 'code' ? 'invalid_code' : 'invalid_credentials';
  const revoked = await recordFailure(trx, ctx, session, reason);
  return { message: wrongProof(account), revoked };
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
    const method = account.app === 'none' ? 'password' : 'totp';
    return { kind: 'confirmed', at: await confirm(trx, ctx, session, method) };
  });
}

export function reauthRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(reauthenticateRoute, async ({ body }, ctx) => {
      const session = requireSession(ctx);
      const proof = { password: body.password, code: body.code };
      const outcome = await oneProofAtATime(session.userId, () =>
        attempt(deps, ctx, session, proof),
      );
      if (outcome.kind === 'refused') {
        const { revoked, message } = outcome.refusal;
        throw new HttpError('unauthenticated', revoked ? LOCKED_OUT : message);
      }
      return { body: { reauthenticatedAt: outcome.at.toISOString() } };
    }),
  ];
}
