import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { EMAIL_MAX_LENGTH, normalizeEmail } from '../../base/config/email-address.ts';
import { constantTimeEqual } from '../../base/crypto/crypto.ts';
import { HttpError } from '../../base/http/errors.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { underLock } from './events.ts';
import { clearAttempts, type LoginAttempt } from './login-attempts.ts';
import {
  issueToken,
  SIGNED_TOKEN_MAX_LENGTH,
  verifyToken,
} from './one-time-tokens/signed-token.ts';
import { openSession, recordWrongPassword, setSessionCookie, takeAttempt } from './open-session.ts';
import { verifyPassword } from './password.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from './routes.ts';
import {
  accountBinding,
  type CodeKind,
  type LockedAccount,
  lockAccount,
  readBinding,
} from './second-factor/account.ts';
import { clearWrongCodes, codeWait, countWrongCode } from './second-factor/attempts.ts';
import { CHALLENGE } from './second-factor/challenge.ts';
import { appChanged, checkCode } from './second-factor/checked-code.ts';
import { CODE_MAX_LENGTH, type TypedCode, usableKinds, useCode } from './second-factor/codes.ts';
import { lookupLogin } from './store.ts';

const INVALID_CREDENTIALS = 'The email or password is incorrect.';
const CHALLENGE_INVALID = 'The sign-in has expired. Enter the password again.';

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
      methods: z.array(z.enum(['passkey', ...KindSchema.options])),
      appOff: z.boolean(),
    }),
  ]),
  summary: 'Sign in with email and password',
  description:
    'Wrong passwords slow the next attempt down, per account and client address and per account: 429 `rate_limited` with `Retry-After`, at most a minute, without checking the password. An email that no account has is treated the same. A right password on an account with a second factor opens no session: the answer is `code_required` with a challenge for `POST /v1/auth/login/code`, good for 5 minutes. `methods` names what works now; it is empty when only the operator can help. `appOff` says that the account has an authenticator app whose codes were switched off after too many wrong ones. `passkey` means `POST /v1/auth/login/passkey`, which needs no challenge from here.',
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
    'Takes the challenge of `POST /v1/auth/login` and a code from the authenticator app or a recovery code. Each code works once. A wrong one is 422 at `body.code` with `incorrect`. Wrong codes in a row, counted per account and kind, make the next one wait (429 with `Retry-After`, at most a minute); after 100 that kind answers 422 `switched_off` until the person signs in with the other kind or a passkey. 401 when the challenge has expired, or the password or the second factor has changed since. While codes cannot be checked, one gets 503 `unavailable` and counts nowhere; a recovery code still works. Codes of the app of one person are checked one after another; with 4 waiting, the next gets the same 429.',
  tags: ['auth'],
});

type SignInResult =
  | { readonly kind: 'signed_in'; readonly token: string }
  | {
      readonly kind: 'code_required';
      readonly challenge: string;
      readonly methods: ('passkey' | CodeKind)[];
      readonly appOff: boolean;
    }
  | { readonly kind: 'refused' };

type CodeResult =
  | { readonly kind: 'signed_in'; readonly token: string }
  | { readonly kind: 'stale' | 'incorrect' | 'switched_off' }
  | { readonly kind: 'waiting'; readonly seconds: number };

async function refuse(deps: AuthDeps, ctx: RequestContext, userId: string | null): Promise<never> {
  await recordWrongPassword(deps, ctx, userId);
  throw new HttpError('unauthenticated', INVALID_CREDENTIALS);
}

async function afterPassword(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  checked: { readonly userId: string; readonly hash: string; readonly attempt: LoginAttempt },
): Promise<SignInResult> {
  const { userId } = checked;
  const account = await lockAccount(trx, userId, rpIdOf(deps.publicBaseUrl));
  if (account === null || account.passwordHash !== checked.hash) return { kind: 'refused' };
  const ctx = underLock(deps, arrived);
  await clearAttempts(trx, deps.keys.loginAttempt, checked.attempt);
  if (account.secondFactor === 'none') {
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
    appOff: account.app === 'off',
  };
}

function bindLogin(deps: AuthDeps) {
  return bindRoute(loginRoute, async ({ body }, ctx) => {
    const email = normalizeEmail(body.email);
    const attempt: LoginAttempt = { email, clientIp: ctx.clientIp };
    await takeAttempt(deps, attempt);
    const found = await deps.db.withActor({ kind: 'system' }, (trx) =>
      lookupLogin(trx, email, rpIdOf(deps.publicBaseUrl)),
    );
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
      const { challenge, methods, appOff } = result;
      return { body: { status: 'code_required' as const, challenge, methods, appOff } };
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
  if (typed.kind === 'totp' && account.app === 'none') return { kind: 'incorrect' };
  if (counts[typed.kind].off) return { kind: 'switched_off' };
  if (typed.kind === 'totp' && appChanged(account, typed.checked)) return { kind: 'stale' };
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
    const { method: kind, code } = body;
    const of = { userId, line: userId };
    const holds = await deps.db.withActor({ kind: 'user', id: userId }, async (trx) => {
      const now = await readBinding(trx, userId);
      return now !== null && constantTimeEqual(now, binding);
    });
    // Judged again under the lock. A challenge that is over would otherwise take the person's place in the line.
    if (!holds) throw codeRefusal({ kind: 'stale' });
    const typed: TypedCode =
      kind === 'totp' ? { kind, checked: await checkCode(deps, of, code) } : { kind, code };
    const result = await deps.db.withActor(
      { kind: 'user', id: userId },
      async (trx): Promise<CodeResult> => {
        const account = await lockAccount(trx, userId, rpIdOf(deps.publicBaseUrl));
        const locked = underLock(deps, ctx);
        if (account === null || account.secondFactor === 'none') return { kind: 'stale' };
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
