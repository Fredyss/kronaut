import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { constantTimeEqual } from '../../base/crypto/crypto.ts';
import { HttpError } from '../../base/http/errors.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { EMAIL_MAX_LENGTH, normalizeEmail } from './email.ts';
import { recordEvent, underLock } from './events.ts';
import { clearAttempts, countAttempt, type LoginAttempt } from './login-attempts.ts';
import { verifyPassword } from './password.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from './routes.ts';
import {
  accountBinding,
  type CodeKind,
  type LockedAccount,
  lockAccount,
} from './second-factor/account.ts';
import { clearWrongCodes, codeWait, countWrongCode } from './second-factor/attempts.ts';
import { CHALLENGE } from './second-factor/challenge.ts';
import { CODE_MAX_LENGTH, type TypedCode, usableKinds, useCode } from './second-factor/codes.ts';
import { createSession, SESSION_ABSOLUTE_MS, SESSION_COOKIE } from './session.ts';
import { issueToken, SIGNED_TOKEN_MAX_LENGTH, verifyToken } from './signed-token.ts';
import { lookupLogin } from './store.ts';

const INVALID_CREDENTIALS = 'The email or password is incorrect.';
const CHALLENGE_INVALID = 'The sign-in has expired. Enter the password again.';
const NEVER = Temporal.Instant.fromEpochMilliseconds(0);
const REPLACE_WINDOW = { minutes: 15 } as const;

const KindSchema = z.enum(['totp', 'recovery_code']);
const SignedIn = z.object({ status: z.literal('signed_in'), userId: z.string() });

const loginRoute = defineRoute({
  id: 'auth.login',
  method: 'POST',
  path: '/v1/auth/login',
  auth: 'public',
  action: null,
  body: z.object({
    email: z.string().trim().min(1).max(EMAIL_MAX_LENGTH),
    password: z.string().min(1).max(LOGIN_PASSWORD_MAX_LENGTH),
  }),
  response: z.discriminatedUnion('status', [
    SignedIn,
    z.object({
      status: z.literal('code_required'),
      challenge: z.string(),
      methods: z.array(KindSchema),
    }),
  ]),
  summary: 'Sign in with email and password',
  description:
    'Wrong passwords slow the next attempt down, per account and client address and per account: 429 `rate_limited` with `Retry-After`, at most a minute, without checking the password. An email that no account has is treated the same. A right password on an account with a second factor opens no session: the answer is `code_required` with a challenge for `POST /v1/auth/login/code`, good for 5 minutes. `methods` names the kinds of code that work now; it is empty when only the operator can help.',
  tags: ['auth'],
});

const loginCodeRoute = defineRoute({
  id: 'auth.login_code',
  method: 'POST',
  path: '/v1/auth/login/code',
  auth: 'public',
  action: null,
  body: z.object({
    challenge: z.string().max(SIGNED_TOKEN_MAX_LENGTH),
    method: KindSchema,
    code: z.string().min(1).max(CODE_MAX_LENGTH),
  }),
  response: SignedIn,
  summary: 'Finish signing in with a code',
  description:
    'Takes the challenge of `POST /v1/auth/login` and a code from the authenticator app or a recovery code. Each code works once. A wrong one is 422 at `body.code` with `incorrect`. Wrong codes in a row, counted per account and kind, make the next one wait (429 with `Retry-After`, at most a minute); after 100 that kind answers 422 `switched_off` until the person signs in with the other kind. 401 when the challenge has expired, or the password or the second factor has changed since.',
  tags: ['auth'],
});

type SignInResult =
  | { readonly kind: 'signed_in'; readonly token: string }
  | { readonly kind: 'code_required'; readonly challenge: string; readonly methods: CodeKind[] }
  | { readonly kind: 'refused' };

type CodeResult =
  | { readonly kind: 'signed_in'; readonly token: string }
  | { readonly kind: 'stale' | 'incorrect' | 'switched_off' }
  | { readonly kind: 'waiting'; readonly seconds: number };

// Counted as wrong before the password is checked, so parallel guesses can't outrun the count.
async function takeAttempt(deps: AuthDeps, attempt: LoginAttempt): Promise<void> {
  const counted = await deps.db.withActor({ kind: 'system' }, (trx) =>
    countAttempt(trx, deps.keys.loginAttempt, attempt),
  );
  if (counted.allowed) return;
  throw new HttpError('rate_limited', 'Too many attempts. Try again later.', {
    retryAfterSeconds: counted.retryAfterSeconds,
  });
}

async function refuse(deps: AuthDeps, ctx: RequestContext, userId: string | null): Promise<never> {
  await deps.db.withActor({ kind: 'system' }, (trx) =>
    recordEvent(trx, ctx, {
      kind: 'auth.login_failed',
      userId,
      detail: { reason: 'invalid_credentials' },
    }),
  );
  throw new HttpError('unauthenticated', INVALID_CREDENTIALS);
}

async function openSession(
  trx: TenantDb,
  deps: AuthDeps,
  ctx: RequestContext,
  { userId, method }: { readonly userId: string; readonly method: 'password' | CodeKind },
): Promise<string> {
  const recovery = method === 'recovery_code';
  const session = await createSession(trx, deps.keys.session, {
    userId,
    now: ctx.now,
    openedWith: method,
    reauthenticatedAt: recovery ? NEVER : ctx.now,
    enrolUntil: recovery ? ctx.now.add(REPLACE_WINDOW) : null,
  });
  await recordEvent(trx, ctx, { kind: 'auth.login_succeeded', userId, detail: { method } });
  return session.token;
}

async function afterPassword(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  checked: { readonly userId: string; readonly hash: string; readonly attempt: LoginAttempt },
): Promise<SignInResult> {
  const { userId } = checked;
  const account = await lockAccount(trx, userId);
  if (account === null || account.passwordHash !== checked.hash) return { kind: 'refused' };
  const ctx = underLock(deps, arrived);
  await clearAttempts(trx, deps.keys.loginAttempt, checked.attempt);
  if (account.seed === null) {
    return {
      kind: 'signed_in',
      token: await openSession(trx, deps, ctx, { userId, method: 'password' }),
    };
  }
  const binding = await accountBinding(trx, account);
  return {
    kind: 'code_required',
    challenge: issueToken(CHALLENGE, deps.keys.challenge, { userId, binding, now: ctx.now }),
    methods: await usableKinds(trx, account),
  };
}

function setSessionCookie(ctx: RequestContext, token: string): void {
  ctx.setCookie(SESSION_COOKIE, token, { maxAgeSeconds: SESSION_ABSOLUTE_MS / 1000 });
}

function bindLogin(deps: AuthDeps) {
  return bindRoute(loginRoute, async ({ body }, ctx) => {
    const email = normalizeEmail(body.email);
    const attempt: LoginAttempt = { email, clientIp: ctx.clientIp };
    await takeAttempt(deps, attempt);
    const found = await deps.db.withActor({ kind: 'system' }, (trx) => lookupLogin(trx, email));
    const hash = found?.password_hash ?? null;
    const verified = await verifyPassword(hash, body.password);
    if (found === undefined || hash === null || !verified) {
      return await refuse(deps, ctx, found?.user_id ?? null);
    }
    const userId = found.user_id;
    const result = await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
      afterPassword(trx, deps, ctx, { userId, hash, attempt }),
    );
    if (result.kind === 'refused') return await refuse(deps, ctx, userId);
    if (result.kind === 'code_required') {
      const { challenge, methods } = result;
      return { body: { status: 'code_required' as const, challenge, methods } };
    }
    setSessionCookie(ctx, result.token);
    return { body: { status: 'signed_in' as const, userId: encodePublicId('user', userId) } };
  });
}

async function judgeCode(
  trx: TenantDb,
  deps: AuthDeps,
  ctx: RequestContext,
  { account, typed }: { readonly account: LockedAccount; readonly typed: TypedCode },
): Promise<CodeResult> {
  const { userId, counts } = account;
  const key = deps.keys.loginAttempt;
  if (counts[typed.kind].off) return { kind: 'switched_off' };
  const seconds = await codeWait(trx, key, typed.kind, userId);
  if (seconds > 0) return { kind: 'waiting', seconds };
  if (!(await useCode(trx, ctx, deps, { account, typed }))) {
    await countWrongCode(trx, ctx, key, { account, kind: typed.kind });
    return { kind: 'incorrect' };
  }
  await clearWrongCodes(trx, key, userId, ['totp', 'recovery_code']);
  return {
    kind: 'signed_in',
    token: await openSession(trx, deps, ctx, { userId, method: typed.kind }),
  };
}

function codeRefusal(result: Exclude<CodeResult, { kind: 'signed_in' }>): HttpError {
  if (result.kind === 'stale') return new HttpError('unauthenticated', CHALLENGE_INVALID);
  if (result.kind === 'waiting') {
    return new HttpError('rate_limited', 'Too many wrong codes. Try again later.', {
      retryAfterSeconds: result.seconds,
    });
  }
  const off = result.kind === 'switched_off';
  return new HttpError(
    'unprocessable',
    off ? 'This kind of code is switched off after too many wrong ones.' : 'The code is incorrect.',
    { details: [{ path: 'body.code', code: result.kind }] },
  );
}

function bindLoginCode(deps: AuthDeps) {
  return bindRoute(loginCodeRoute, async ({ body }, ctx) => {
    const verify = (now: Temporal.Instant) =>
      verifyToken(CHALLENGE, deps.keys.challenge, body.challenge, now);
    const verified = verify(ctx.now);
    if (verified === null) throw codeRefusal({ kind: 'stale' });
    const { userId, binding } = verified;
    const typed: TypedCode = { kind: body.method, code: body.code };
    const result = await deps.db.withActor(
      { kind: 'user', id: userId },
      async (trx): Promise<CodeResult> => {
        const account = await lockAccount(trx, userId);
        const locked = underLock(deps, ctx);
        if (account === null || account.seed === null) return { kind: 'stale' };
        if (verify(locked.now) === null) return { kind: 'stale' };
        if (!constantTimeEqual(await accountBinding(trx, account), binding)) {
          return { kind: 'stale' };
        }
        return await judgeCode(trx, deps, locked, { account, typed });
      },
    );
    if (result.kind !== 'signed_in') throw codeRefusal(result);
    setSessionCookie(ctx, result.token);
    return { body: { status: 'signed_in' as const, userId: encodePublicId('user', userId) } };
  });
}

export function signInRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindLogin(deps), bindLoginCode(deps)];
}
