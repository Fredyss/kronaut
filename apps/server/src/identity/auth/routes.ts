import { defineRoute } from '@kronaut/contract';
import { encodePublicId, SELF_ACTION } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import * as z from 'zod';
import { DEFAULT_SOURCE_URL } from '../../base/config/config.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { HttpDeps } from '../../base/http/pipeline/kernel.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { deleteAfter } from '../../base/workspaces/open.ts';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/jobs.ts';
import { recordEvent, requireSession } from './events.ts';
import { isInstanceAdmin } from './instance-admins.ts';
import { checkPassword, hashPassword } from './password.ts';
import { readUser, SESSION_INVALID, UserSchema } from './profile.ts';
import { passwordBinding, RESET_TOKEN_MAX_LENGTH, verifyResetToken } from './reset-token.ts';
import { readTotpState } from './second-factor/account.ts';
import { revokeAllSessions, revokeSession, SESSION_COOKIE } from './session.ts';
import {
  readClosedWorkspaces,
  readPasswordHash,
  readUserWorkspaces,
  replacePasswordHash,
} from './store.ts';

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
  response: z.undefined(),
  status: 204,
  summary: 'Set a new password with a one-time link',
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
    secondFactor: z.object({ totp: z.enum(['on', 'off', 'none']) }),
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
  extends Pick<HttpDeps, 'db' | 'keys' | 'clock' | 'instanceAdmins' | 'sourceUrl'> {
  readonly keyring: Keyring;
}

function bindLogout(deps: AuthDeps) {
  return bindRoute(logoutRoute, async (_input, ctx) => {
    const session = requireSession(ctx);
    await deps.db.withActor({ kind: 'user', id: session.userId }, (trx) =>
      revokeSession(trx, session.sessionId),
    );
    ctx.clearCookie(SESSION_COOKIE);
    return { body: undefined };
  });
}

function bindPasswordReset(deps: AuthDeps) {
  return bindRoute(passwordResetRoute, async ({ body }, ctx) => {
    const verified = verifyResetToken(deps.keys.reset, body.token, ctx.now);
    if (verified === null) throw new HttpError('invalid_request', INVALID_RESET_LINK);
    const { userId } = verified;
    await deps.db.withActor({ kind: 'user', id: userId }, async (trx) => {
      const user = await readPasswordHash(trx, userId);
      if (user === undefined || !passwordBinding(user.password_hash).equals(verified.binding)) {
        throw new HttpError('invalid_request', INVALID_RESET_LINK);
      }
      const problem = checkPassword(body.password);
      if (problem !== null) {
        throw new HttpError('unprocessable', 'The password does not meet the policy.', {
          details: [{ path: 'password', code: problem }],
        });
      }
      const replaced = await replacePasswordHash(trx, userId, {
        from: user.password_hash,
        to: await hashPassword(body.password),
      });
      if (!replaced) throw new HttpError('invalid_request', INVALID_RESET_LINK);
      await revokeAllSessions(trx, userId);
      await recordEvent(trx, ctx, { kind: 'user.password_reset', userId, detail: {} });
      if (user.password_hash === null) return;
      const queuedAt = ctx.now.toString();
      await enqueueSecurityNotice(trx, { userId, notice: 'password_changed', queuedAt });
    });
    return { body: undefined };
  });
}

function bindMe(deps: AuthDeps) {
  return bindRoute(meRoute, async (_input, ctx) => {
    const session = requireSession(ctx);
    const { user, totp, workspaces, closed } = await deps.db.withActor(
      { kind: 'user', id: session.userId },
      async (trx) => {
        const row = await readUser(trx, session.userId);
        return {
          user: row,
          totp: await readTotpState(trx, session.userId),
          workspaces: await readUserWorkspaces(trx, session.userId),
          closed: await readClosedWorkspaces(trx, session.userId),
        };
      },
    );
    if (user === undefined) {
      throw new HttpError('unauthenticated', SESSION_INVALID);
    }
    const sorted = [...workspaces].sort(
      (a, b) => a.name.localeCompare(b.name, 'en') || (a.workspace_id < b.workspace_id ? -1 : 1),
    );
    return {
      body: {
        user,
        secondFactor: { totp },
        instanceAdmin: isInstanceAdmin(deps.instanceAdmins, user.email),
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
