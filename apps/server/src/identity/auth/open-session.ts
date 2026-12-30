import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { recordEvent } from './events.ts';
import { countAttempt, type LoginAttempt } from './login-attempts.ts';
import type { AuthDeps } from './routes.ts';
import type { CodeKind } from './second-factor/account.ts';
import { createSession, SESSION_ABSOLUTE_MS, SESSION_COOKIE } from './session.ts';

const NEVER = Temporal.Instant.fromEpochMilliseconds(0);
const SETUP_WINDOW = { minutes: 15 } as const;

type Opening = { readonly userId: string; readonly maySetUp?: boolean } & (
  | { readonly method: 'password' | CodeKind }
  | { readonly method: 'passkey'; readonly challenge: string }
);

// Counted as wrong before the password is checked, so parallel guesses can't outrun the count.
export async function takeAttempt(deps: AuthDeps, attempt: LoginAttempt): Promise<void> {
  const counted = await deps.db.withActor({ kind: 'system' }, (trx) =>
    countAttempt(trx, deps.keys.loginAttempt, attempt),
  );
  if (counted.allowed) return;
  throw new HttpError('rate_limited', 'Too many attempts. Try again later.', {
    retryAfterSeconds: counted.retryAfterSeconds,
  });
}

export async function recordWrongPassword(
  deps: AuthDeps,
  ctx: RequestContext,
  userId: string | null,
): Promise<void> {
  await deps.db.withActor({ kind: 'system' }, (trx) =>
    recordEvent(trx, ctx, {
      kind: 'auth.login_failed',
      userId,
      detail: { reason: 'invalid_credentials' },
    }),
  );
}

export async function openSession(
  trx: TenantDb,
  deps: AuthDeps,
  ctx: RequestContext,
  opening: Opening,
): Promise<string> {
  const { userId, method, maySetUp = false } = opening;
  const recovery = method === 'recovery_code';
  const session = await createSession(trx, deps.keys.session, {
    userId,
    now: ctx.now,
    openedWith: method,
    reauthenticatedAt: recovery ? NEVER : ctx.now,
    enrolUntil: recovery || maySetUp ? ctx.now.add(SETUP_WINDOW) : null,
  });
  const detail =
    opening.method === 'passkey' ? { method, challenge: opening.challenge } : { method };
  await recordEvent(trx, ctx, { kind: 'auth.login_succeeded', userId, detail });
  return session.token;
}

export function setSessionCookie(ctx: RequestContext, token: string): void {
  ctx.setCookie(SESSION_COOKIE, token, { maxAgeSeconds: SESSION_ABSOLUTE_MS / 1000 });
}
