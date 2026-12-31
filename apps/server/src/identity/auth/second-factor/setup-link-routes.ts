import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { normalizeEmail } from '../../../base/config/email-address.ts';
import { HttpError } from '../../../base/http/errors.ts';
import {
  type BoundRoute,
  bindRoute,
  type RequestContext,
  type SessionInfo,
} from '../../../base/http/request.ts';
import { rpIdOf } from '../../../infrastructure/passkeys/site.ts';
import { recordEvent, requireSession, underLock } from '../events.ts';
import { clearAttempts, type LoginAttempt } from '../login-attempts.ts';
import { SIGNED_TOKEN_MAX_LENGTH } from '../one-time-tokens/signed-token.ts';
import {
  openSession,
  recordWrongPassword,
  setSessionCookie,
  takeAttempt,
} from '../open-session.ts';
import { verifyPassword } from '../password.ts';
import { readUser } from '../profile.ts';
import { actorOf, lockForSession } from '../reauth.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from '../routes.ts';
import { lookupLogin } from '../store.ts';
import { lockAccount } from './account.ts';
import {
  LINK_OPENED,
  setupLink,
  setupLinkId,
  setupLinkUsable,
  verifySetupLink,
} from './setup-link.ts';
import { setupLinkMessage } from './setup-link-mail.ts';

const RESEND_SECONDS = 60;
const LINK_MAILED = 'user.setup_link_mailed';
const INVALID_LINK = 'The link is invalid or has expired.';

const mailRoute = defineRoute({
  id: 'auth.setup_link',
  method: 'POST',
  path: '/v1/auth/setup-link',
  auth: 'session',
  action: SELF_ACTION,
  response: z.object({ mailed: z.boolean() }),
  idempotency: false,
  summary: 'Email me a link to set up a second factor',
  description:
    "Sends a one-time link, good for 15 minutes, to the account's own address, at most once a minute (429 with `Retry-After`). `mailed` is false when no email could be sent: then the operator can print a link. 409 on an account that has a second factor. This session gets no right to set one up.",
  tags: ['auth'],
});

const openRoute = defineRoute({
  id: 'auth.setup_link_open',
  method: 'POST',
  path: '/v1/auth/setup-link/open',
  auth: 'public',
  action: null,
  body: z.object({
    token: z.string().max(SIGNED_TOKEN_MAX_LENGTH),
    password: z.string().min(1).max(LOGIN_PASSWORD_MAX_LENGTH),
  }),
  response: z.undefined(),
  status: 204,
  summary: 'Open a setup link with the password',
  description:
    'Opens a session that may set up a passkey or an authenticator app for 15 minutes. The link works once. 400 when it is used, expired, or older than a password or second factor change; 422 at `body.password` with `incorrect` for a wrong password, which counts like one at sign-in (429 with `Retry-After`).',
  tags: ['auth'],
});

async function secondsToWait(trx: TenantDb, userId: string, now: Temporal.Instant) {
  const last = await trx
    .selectFrom('security_events')
    .select('occurred_at')
    .where('user_id', '=', userId)
    .where('kind', '=', LINK_MAILED)
    .where('occurred_at', '>', toDate(now.subtract({ seconds: RESEND_SECONDS })))
    .orderBy('occurred_at', 'desc')
    .limit(1)
    .executeTakeFirst();
  if (last === undefined) return 0;
  const passed = (now.epochMilliseconds - last.occurred_at.getTime()) / 1000;
  return Math.min(RESEND_SECONDS, Math.ceil(RESEND_SECONDS - passed));
}

async function prepareMail(deps: AuthDeps, arrived: RequestContext, session: SessionInfo) {
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    if (account.secondFactor !== 'none') {
      throw new HttpError('conflict', 'The account already has a second factor.');
    }
    const user = await readUser(trx, session.userId);
    if (deps.mailer === null || user === undefined || user.email === null) return null;
    const retryAfterSeconds = await secondsToWait(trx, session.userId, ctx.now);
    if (retryAfterSeconds > 0) {
      throw new HttpError('rate_limited', 'A link was just sent. Wait before asking again.', {
        retryAfterSeconds,
      });
    }
    await recordEvent(trx, ctx, { kind: LINK_MAILED, userId: session.userId, detail: {} });
    const { publicBaseUrl: publicUrl } = deps;
    const link = await setupLink(trx, deps.keys.setupLink, { account, now: ctx.now, publicUrl });
    return setupLinkMessage({ email: user.email, locale: user.locale }, link);
  });
}

function bindMail(deps: AuthDeps) {
  return bindRoute(mailRoute, async (_input, ctx) => {
    const message = await prepareMail(deps, ctx, requireSession(ctx));
    if (message === null || deps.mailer === null) return { body: { mailed: false } };
    const result = await deps.mailer.send(message);
    if (result !== 'sent') ctx.logger.warn({ result }, 'setup link email not sent');
    return { body: { mailed: result === 'sent' } };
  });
}

interface Opening {
  readonly userId: string;
  readonly token: string;
  readonly hash: string;
  readonly attempt: LoginAttempt;
}

async function openLink(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  { userId, token, hash, attempt }: Opening,
): Promise<string | null> {
  const account = await lockAccount(trx, userId, rpIdOf(deps.publicBaseUrl));
  const ctx = underLock(deps, arrived);
  const link = verifySetupLink(deps.keys.setupLink, token, ctx.now);
  if (account === null || link === null || account.passwordHash !== hash) return null;
  const id = setupLinkId(token);
  if (!(await setupLinkUsable(trx, account, { id, binding: link.binding }))) return null;
  await clearAttempts(trx, deps.keys.loginAttempt, attempt);
  await recordEvent(trx, ctx, { kind: LINK_OPENED, userId, detail: { link: id } });
  return await openSession(trx, deps, ctx, { userId, method: 'password', maySetUp: true });
}

async function emailForLink(
  deps: AuthDeps,
  arrived: RequestContext,
  token: string,
): Promise<{ readonly userId: string; readonly email: string } | null> {
  const link = verifySetupLink(deps.keys.setupLink, token, arrived.now);
  if (link === null) return null;
  const { userId, binding } = link;
  return await deps.db.withActor({ kind: 'user', id: userId }, async (trx) => {
    const account = await lockAccount(trx, userId, rpIdOf(deps.publicBaseUrl));
    if (account === null) return null;
    if (!(await setupLinkUsable(trx, account, { id: setupLinkId(token), binding }))) return null;
    const email = (await readUser(trx, userId))?.email ?? null;
    return email === null ? null : { userId, email: normalizeEmail(email) };
  });
}

function bindOpen(deps: AuthDeps) {
  return bindRoute(openRoute, async ({ body: { token, password } }, ctx) => {
    const owner = await emailForLink(deps, ctx, token);
    if (owner === null) throw new HttpError('invalid_request', INVALID_LINK);
    const { userId, email } = owner;
    const attempt = { email, clientIp: ctx.clientIp };
    await takeAttempt(deps, attempt);
    const found = await deps.db.withActor({ kind: 'system' }, (trx) =>
      lookupLogin(trx, email, rpIdOf(deps.publicBaseUrl)),
    );
    const hash = found?.password_hash ?? null;
    if (!(await verifyPassword(hash, password)) || hash === null) {
      await recordWrongPassword(deps, ctx, userId);
      throw new HttpError('unprocessable', 'The password is incorrect.', {
        details: [{ path: 'body.password', code: 'incorrect' }],
      });
    }
    const opened = await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
      openLink(trx, deps, ctx, { userId, token, hash, attempt }),
    );
    if (opened === null) throw new HttpError('invalid_request', INVALID_LINK);
    setSessionCookie(ctx, opened);
    return { body: undefined };
  });
}

export function setupLinkRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindMail(deps), bindOpen(deps)];
}
