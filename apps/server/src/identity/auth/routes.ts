import { defineRoute } from '@kronaut/contract';
import { encodePublicId, SELF_ACTION } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Mailer } from '@kronaut/egress/smtp';
import * as z from 'zod';
import type { BrokerClient } from '../../base/broker/client.ts';
import { DEFAULT_SOURCE_URL } from '../../base/config/config.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { HttpDeps } from '../../base/http/pipeline/kernel.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { deleteAfter } from '../../base/workspaces/open.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { accessReviewDue } from './access-review/due.ts';
import { requireSession, underLock } from './events.ts';
import { isInstanceAdmin } from './instance-admins.ts';
import {
  RESET_TOKEN_MAX_LENGTH,
  resetBinding,
  verifyResetToken,
} from './one-time-tokens/reset-token.ts';
import { restoreMark } from './one-time-tokens/restore-mark.ts';
import { setSessionCookie } from './open-session.ts';
import { readUser, SESSION_INVALID, UserSchema } from './profile.ts';
import { revokeSession } from './revoke-sessions.ts';
import { lockAccount } from './second-factor/account.ts';
import { needsSecondFactor, readFactorState, SecondFactorSchema } from './second-factor/state.ts';
import { SESSION_COOKIE } from './session.ts';
import { replacePassword } from './sign-up/replace-password.ts';
import { readClosedWorkspaces, readUserWorkspaces } from './store.ts';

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
    'db' | 'keys' | 'clock' | 'instanceAdmins' | 'sourceUrl' | 'publicBaseUrl' | 'accessSignUp'
  > {
  readonly broker: BrokerClient;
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

interface Reset {
  readonly userId: string;
  readonly token: string;
  readonly password: string;
}

// Answers the token of the session that a new account gets with its first password.
async function resetPassword(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  { userId, token, password }: Reset,
): Promise<string | null> {
  const account = await lockAccount(trx, userId, rpIdOf(deps.publicBaseUrl));
  const link = verifyResetToken(deps.keys.reset, token, underLock(deps, arrived).now);
  if (account === null || link === null) throw new HttpError('invalid_request', INVALID_RESET_LINK);
  const binding = resetBinding({ ...account, restored: await restoreMark(trx) });
  if (!binding.equals(link.binding)) throw new HttpError('invalid_request', INVALID_RESET_LINK);
  const result = await replacePassword(trx, deps, arrived, { account, password, way: 'link' });
  if (result.kind === 'lost') throw new HttpError('invalid_request', INVALID_RESET_LINK);
  return result.firstSession;
}

function bindPasswordReset(deps: AuthDeps) {
  return bindRoute(passwordResetRoute, async ({ body }, ctx) => {
    // Judged again under the lock. A link that is over already never waits for it.
    const verified = verifyResetToken(deps.keys.reset, body.token, ctx.now);
    if (verified === null) throw new HttpError('invalid_request', INVALID_RESET_LINK);
    const { userId } = verified;
    const session = await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
      resetPassword(trx, deps, ctx, { ...body, userId }),
    );
    if (session !== null) setSessionCookie(ctx, session);
    return { body: { setup: session !== null } };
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
