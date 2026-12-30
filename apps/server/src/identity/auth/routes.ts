import { defineRoute } from '@kronaut/contract';
import { encodePublicId, SELF_ACTION } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import type { TenantDb } from '@kronaut/db';
import type { Mailer } from '@kronaut/egress/smtp';
import * as z from 'zod';
import { DEFAULT_SOURCE_URL } from '../../base/config/config.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { HttpDeps } from '../../base/http/pipeline/kernel.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { deleteAfter } from '../../base/workspaces/open.ts';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/security-notice-jobs.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { accessReviewDue } from './access-review/due.ts';
import { recordEvent, requireSession, underLock } from './events.ts';
import { isInstanceAdmin } from './instance-admins.ts';
import {
  RESET_TOKEN_MAX_LENGTH,
  resetBinding,
  verifyResetToken,
} from './one-time-tokens/reset-token.ts';
import { restoreMark } from './one-time-tokens/restore-mark.ts';
import type { VerifiedToken } from './one-time-tokens/signed-token.ts';
import { openSession, setSessionCookie } from './open-session.ts';
import { hashPassword, replacementProblem } from './password.ts';
import { readUser, SESSION_INVALID, UserSchema } from './profile.ts';
import { revokeAllSessions, revokeSession } from './revoke-sessions.ts';
import { lockAccount } from './second-factor/account.ts';
import { needsSecondFactor, readFactorState, SecondFactorSchema } from './second-factor/state.ts';
import { SESSION_COOKIE } from './session.ts';
import { readClosedWorkspaces, readUserWorkspaces, replacePasswordHash } from './store.ts';

export const LOGIN_PASSWORD_MAX_LENGTH = 1024;

const INVALID_RESET_LINK = 'The link is invalid or has expired.';

const logoutRoute = defineRoute({
  id: 'auth.logout',
  method: 'POST',
  path: '/v1/auth/logout',
  auth: 'session',
  action: SELF_ACTION,
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Sign out of the current session',
  tags: ['auth'],
});

const passwordResetRoute = defineRoute({
  id: 'auth.password_reset',
  method: 'POST',
  path: '/v1/auth/password',
  auth: 'public',
  action: null,
  body: z.object({
    token: z.string().max(RESET_TOKEN_MAX_LENGTH),
    password: z.string().max(LOGIN_PASSWORD_MAX_LENGTH),
  }),
  response: z.object({ setup: z.boolean() }),
  summary: 'Set a new password with a one-time link',
  description:
    'Signs every session of the person out. The first password of a new account also opens a session, and `setup` is true: for 15 minutes that session may set up a passkey or an authenticator app. 422 at `password` when the new password breaks the policy, with `unchanged` when it is the current one.',
  tags: ['auth'],
});

const meRoute = defineRoute({
  id: 'auth.me',
  method: 'GET',
  path: '/v1/me',
  auth: 'session',
  action: SELF_ACTION,
  response: z.object({
    user: UserSchema,
    secondFactor: SecondFactorSchema,
    accessReviewDue: z.boolean(),
    instanceAdmin: z.boolean(),
    instanceAdminsConfigured: z.boolean(),
    sourceUrl: z.string(),
    workspaces: z.array(
      z.object({ id: z.string(), name: z.string(), role: z.string(), canApprove: z.boolean() }),
    ),
    closedWorkspaces: z.array(
      z.object({ id: z.string(), name: z.string(), deleteAfter: z.iso.datetime() }),
    ),
  }),
  summary: 'The signed-in user and their workspaces',
  description:
    '`closedWorkspaces` are those the user owns that are going to be deleted, with the time until which that can be undone.',
  tags: ['auth'],
});

export interface AuthDeps
  extends Pick<
    HttpDeps,
    'db' | 'keys' | 'clock' | 'instanceAdmins' | 'sourceUrl' | 'publicBaseUrl'
  > {
  readonly keyring: Keyring;
  readonly mailer: Mailer | null;
}

function bindLogout(deps: AuthDeps) {
  return bindRoute(logoutRoute, async (_input, ctx) => {
    const session = requireSession(ctx);
    await deps.db.withActor({ kind: 'user', id: session.userId }, (trx) =>
      revokeSession(trx, session),
    );
    ctx.clearCookie(SESSION_COOKIE);
    return { body: undefined };
  });
}

// Answers the token of the session that a new account gets with its first password.
async function resetPassword(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  { verified, password }: { readonly verified: VerifiedToken; readonly password: string },
): Promise<string | null> {
  const { userId } = verified;
  const account = await lockAccount(trx, userId, rpIdOf(deps.publicBaseUrl));
  if (account === null) throw new HttpError('invalid_request', INVALID_RESET_LINK);
  const binding = resetBinding({ ...account, restored: await restoreMark(trx) });
  if (!binding.equals(verified.binding)) throw new HttpError('invalid_request', INVALID_RESET_LINK);
  const ctx = underLock(deps, arrived);
  const problem = await replacementProblem(account.passwordHash, password);
  if (problem !== null) {
    throw new HttpError('unprocessable', 'The password does not meet the policy.', {
      details: [{ path: 'password', code: problem }],
    });
  }
  const from = account.passwordHash;
  const replaced = await replacePasswordHash(trx, userId, {
    from,
    to: await hashPassword(password),
  });
  if (!replaced) throw new HttpError('invalid_request', INVALID_RESET_LINK);
  await revokeAllSessions(trx, userId);
  const first = from === null;
  await recordEvent(trx, ctx, {
    kind: 'user.password_reset',
    userId,
    detail: first ? { first: true } : {},
  });
  if (first && account.secondFactor === 'none') {
    return await openSession(trx, deps, ctx, { userId, method: 'password', maySetUp: true });
  }
  const queuedAt = ctx.now.toString();
  await enqueueSecurityNotice(trx, { userId, notice: 'password_changed', queuedAt });
  return null;
}

function bindPasswordReset(deps: AuthDeps) {
  return bindRoute(passwordResetRoute, async ({ body }, ctx) => {
    const verified = verifyResetToken(deps.keys.reset, body.token, ctx.now);
    if (verified === null) throw new HttpError('invalid_request', INVALID_RESET_LINK);
    const token = await deps.db.withActor({ kind: 'user', id: verified.userId }, (trx) =>
      resetPassword(trx, deps, ctx, { verified, password: body.password }),
    );
    if (token !== null) setSessionCookie(ctx, token);
    return { body: { setup: token !== null } };
  });
}

function bindMe(deps: AuthDeps) {
  return bindRoute(meRoute, async (_input, ctx) => {
    const session = requireSession(ctx);
    const { user, factor, workspaces, closed, reviewDue } = await deps.db.withActor(
      { kind: 'user', id: session.userId },
      async (trx) => {
        const row = await readUser(trx, session.userId);
        return {
          user: row,
          factor: await readFactorState(trx, session, {
            now: ctx.now,
            rpId: rpIdOf(deps.publicBaseUrl),
          }),
          workspaces: await readUserWorkspaces(trx, session.userId),
          closed: await readClosedWorkspaces(trx, session.userId),
          reviewDue: await accessReviewDue(trx, session.userId),
        };
      },
    );
    if (user === undefined) {
      throw new HttpError('unauthenticated', SESSION_INVALID);
    }
    const instanceAdmin = isInstanceAdmin(deps.instanceAdmins, user.email);
    const sorted = [...workspaces].sort(
      (a, b) => a.name.localeCompare(b.name, 'en') || (a.workspace_id < b.workspace_id ? -1 : 1),
    );
    return {
      body: {
        user,
        secondFactor: {
          ...factor,
          needed: needsSecondFactor({ workspaces, closed, instanceAdmin }),
        },
        accessReviewDue: reviewDue,
        instanceAdmin,
        instanceAdminsConfigured: (deps.instanceAdmins ?? []).length > 0,
        sourceUrl: deps.sourceUrl ?? DEFAULT_SOURCE_URL,
        workspaces: sorted.map((w) => ({
          id: encodePublicId('workspace', w.workspace_id),
          name: w.name,
          role: w.role,
          canApprove: w.can_approve,
        })),
        closedWorkspaces: closed.map((w) => ({
          id: encodePublicId('workspace', w.workspace_id),
          name: w.name,
          deleteAfter: deleteAfter(w.deletion_requested_at).toString({
            smallestUnit: 'millisecond',
          }),
        })),
      },
    };
  });
}

export function authRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindLogout(deps), bindPasswordReset(deps), bindMe(deps)];
}
