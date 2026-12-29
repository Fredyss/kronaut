import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';
import {
  type BoundRoute,
  bindRoute,
  type RequestContext,
  type SessionInfo,
} from '../../base/http/request.ts';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/security-notice-jobs.ts';
import { recordEvent, requireSession, underLock } from './events.ts';
import { checkPassword, hashPassword, samePassword } from './password.ts';
import { oneProofAtATime, type Proof, SessionCode, verifyProof, wrongProof } from './proof.ts';
import {
  actorOf,
  LOCKED_OUT,
  lockForSession,
  markReauthenticated,
  recordFailure,
} from './reauth.ts';
import { type RenewedSession, renewSession, setRenewedCookie } from './renew-session.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from './routes.ts';

const passwordChangeRoute = defineRoute({
  id: 'auth.password_change',
  method: 'POST',
  path: '/v1/auth/password/change',
  auth: 'session',
  action: SELF_ACTION,
  body: z.object({
    currentPassword: z.string().min(1).max(LOGIN_PASSWORD_MAX_LENGTH),
    newPassword: z.string().max(LOGIN_PASSWORD_MAX_LENGTH),
    code: SessionCode,
  }),
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Change my password',
  description:
    'Sets a new password after checking the current one. The same password again is 422 with `unchanged`. Every other session of the user is signed out; this one stays, with a new cookie, and counts as just re-authenticated. An account with a second factor also needs `code`, the current code of its authenticator app; a recovery code is not accepted. A wrong current password or code is 422 at `body.currentPassword` and counts towards the same five-failure lockout as re-authentication; the fifth revokes this session (401). It waits in the same line as re-authentication and gets the same 429.',
  tags: ['auth'],
});

interface Change {
  readonly proof: Proof;
  readonly newPassword: string;
}

type Outcome =
  | { readonly kind: 'changed'; readonly renewed: RenewedSession }
  | { readonly kind: 'revoked' }
  | { readonly kind: 'incorrect'; readonly message: string };

function unprocessable(path: string, code: string, message: string): HttpError {
  return new HttpError('unprocessable', message, { details: [{ path, code }] });
}

async function setPassword(
  trx: TenantDb,
  ctx: RequestContext,
  session: SessionInfo,
  { stored, password }: { readonly stored: string; readonly password: string },
): Promise<void> {
  const updated = await trx
    .updateTable('users')
    .set({ password_hash: await hashPassword(password) })
    .where('id', '=', session.userId)
    .where('erased_at', 'is', null)
    .where(sql<boolean>`password_hash is not distinct from ${stored}`)
    .executeTakeFirst();
  if (updated.numUpdatedRows !== 1n) {
    throw new HttpError('conflict', 'The password was changed meanwhile: try again.');
  }
  await markReauthenticated(trx, session.sessionId, ctx.now);
  await recordEvent(trx, ctx, {
    kind: 'user.password_changed',
    userId: session.userId,
    detail: {},
  });
  await enqueueSecurityNotice(trx, {
    userId: session.userId,
    notice: 'password_changed',
    queuedAt: ctx.now.toString(),
  });
}

async function change(
  deps: AuthDeps,
  arrived: RequestContext,
  session: SessionInfo,
  { proof, newPassword }: Change,
): Promise<Outcome> {
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    const failure = await verifyProof(trx, ctx, deps, { account, proof });
    const stored = account.passwordHash;
    if (failure !== null || stored === null) {
      const reason = failure === 'code' ? 'invalid_code' : 'password_change';
      if (await recordFailure(trx, ctx, session, reason)) return { kind: 'revoked' };
      return { kind: 'incorrect', message: wrongProof(account) };
    }
    await setPassword(trx, ctx, session, { stored, password: newPassword });
    return { kind: 'changed', renewed: await renewSession(trx, deps.keys.session, session) };
  });
}

export function passwordChangeRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(passwordChangeRoute, async ({ body }, ctx) => {
      const problem = samePassword(body.newPassword, body.currentPassword)
        ? 'unchanged'
        : checkPassword(body.newPassword);
      if (problem !== null) {
        throw unprocessable('body.newPassword', problem, 'The password does not meet the policy.');
      }
      const { currentPassword: password, newPassword, code } = body;
      const session = requireSession(ctx);
      const wanted = { proof: { password, code }, newPassword };
      const outcome = await oneProofAtATime(session.userId, () =>
        change(deps, ctx, session, wanted),
      );
      if (outcome.kind === 'revoked') throw new HttpError('unauthenticated', LOCKED_OUT);
      if (outcome.kind === 'incorrect') {
        throw unprocessable('body.currentPassword', 'incorrect', outcome.message);
      }
      setRenewedCookie(ctx, outcome.renewed);
      return { body: undefined };
    }),
  ];
}
