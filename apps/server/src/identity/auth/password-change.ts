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
import {
  checkPassword,
  hashPassword,
  type PasswordProblem,
  samePassword,
  verifyPassword,
} from './password.ts';
import { oneProofAtATime, type Proof, readProof } from './proof.ts';
import { PasskeyProof, SessionCode } from './proof-body.ts';
import { actorOf, lockForSession, markReauthenticated, refuseProof } from './reauth.ts';
import { type RenewedSession, renewSession, setRenewedCookie } from './renew-session.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from './routes.ts';
import { proofError, type Refusal } from './second-factor/proof-error.ts';

const NewPassword = { newPassword: z.string().max(LOGIN_PASSWORD_MAX_LENGTH) };

const passwordChangeRoute = defineRoute({
  id: 'auth.password_change',
  method: 'POST',
  path: '/v1/auth/password/change',
  auth: 'session',
  action: SELF_ACTION,
  body: z.union([
    z.strictObject({
      ...NewPassword,
      currentPassword: z.string().min(1).max(LOGIN_PASSWORD_MAX_LENGTH),
      code: SessionCode,
    }),
    z.strictObject({ ...NewPassword, ...PasskeyProof }),
  ]),
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Change my password',
  description:
    'Sets a new password after checking the current one, or after `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`: then the current password is not needed. The same password again is 422 with `unchanged`. Every other session of the user is signed out; this one stays, with a new cookie, and counts as just re-authenticated. An account with a second factor needs `code` beside the current password, the current code of its authenticator app; a recovery code is not accepted. A wrong current password or code is 422 at `body.currentPassword` and counts towards the same five-failure lockout as re-authentication; the fifth revokes this session (401). A refused passkey is 422 at `body.passkey` with `passkey_refused` and is not counted. It waits in the same line as re-authentication and gets the same 429. While codes cannot be checked, one gets 503 `unavailable` and counts nowhere; 409 `conflict` says that the authenticator app has just changed.',
  tags: ['auth'],
});

interface Change {
  readonly proof: Proof;
  readonly newPassword: string;
}

type Outcome =
  | { readonly kind: 'changed'; readonly renewed: RenewedSession }
  | { readonly kind: 'refused'; readonly refusal: Refusal }
  | { readonly kind: 'unchanged' };

function refusedPassword(code: PasswordProblem): HttpError {
  return new HttpError('unprocessable', 'The password does not meet the policy.', {
    details: [{ path: 'body.newPassword', code }],
  });
}

async function setPassword(
  trx: TenantDb,
  ctx: RequestContext,
  session: SessionInfo,
  { stored, password }: { readonly stored: string | null; readonly password: string },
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
    const wanted = { account, session, proof, wrongPassword: 'password_change' } as const;
    const refusal = await refuseProof(trx, ctx, deps, wanted);
    if (refusal !== null) return { kind: 'refused', refusal };
    const stored = account.passwordHash;
    if (proof.kind === 'passkey' && (await verifyPassword(stored, newPassword))) {
      return { kind: 'unchanged' };
    }
    await setPassword(trx, ctx, session, { stored, password: newPassword });
    return { kind: 'changed', renewed: await renewSession(trx, deps.keys.session, session) };
  });
}

export function passwordChangeRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(passwordChangeRoute, async ({ body }, ctx) => {
      const { newPassword } = body;
      const typed = 'currentPassword' in body;
      const problem =
        typed && samePassword(newPassword, body.currentPassword)
          ? 'unchanged'
          : checkPassword(newPassword);
      if (problem !== null) throw refusedPassword(problem);
      const session = requireSession(ctx);
      const sent = typed ? { password: body.currentPassword, code: body.code } : body;
      const proof = await readProof(deps, ctx, session, sent);
      const outcome = await oneProofAtATime(session.userId, () =>
        change(deps, ctx, session, { proof, newPassword }),
      );
      if (outcome.kind === 'unchanged') throw refusedPassword('unchanged');
      if (outcome.kind === 'refused') throw proofError(outcome.refusal, 'body.currentPassword');
      setRenewedCookie(ctx, outcome.renewed);
      return { body: undefined };
    }),
  ];
}
