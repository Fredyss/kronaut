import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import {
  type PasskeyAnswer,
  PasskeyAnswerSchema,
  type ReadAnswer,
  readAnswer,
} from '../../../infrastructure/passkeys/answer.ts';
import { PasskeyRequestSchema, requestOptions } from '../../../infrastructure/passkeys/request.ts';
import { type PasskeySite, passkeySite } from '../../../infrastructure/passkeys/site.ts';
import { underLock } from '../events.ts';
import {
  type ChallengeOf,
  challengeHolds,
  issueChallenge,
} from '../one-time-tokens/passkey-challenge.ts';
import { restoreMark } from '../one-time-tokens/restore-mark.ts';
import { bindingOf, uuidBytes } from '../one-time-tokens/signed-token.ts';
import { openSession, setSessionCookie } from '../open-session.ts';
import type { AuthDeps } from '../routes.ts';
import { lockAccount } from '../second-factor/account.ts';
import { clearWrongCodes } from '../second-factor/attempts.ts';
import { type FoundPasskey, lookupPasskey } from './passkey-store.ts';
import { usePasskey } from './use-passkey.ts';

const REFUSED = "That passkey didn't work. Use another way to sign in.";
const SYSTEM = { kind: 'system' } as const;

const optionsRoute = defineRoute({
  id: 'auth.login_passkey_options',
  method: 'POST',
  path: '/v1/auth/login/passkey/options',
  auth: 'public',
  action: null,
  response: z.object({ options: PasskeyRequestSchema }),
  summary: 'Start signing in with a passkey',
  description:
    'Answers the request that the browser shows to the person, good for 5 minutes and one sign-in. It names no account. 409 when this instance runs on an IP address, or without HTTPS on anything but localhost, where browsers offer no passkeys.',
  tags: ['auth'],
});

const signInRoute = defineRoute({
  id: 'auth.login_passkey',
  method: 'POST',
  path: '/v1/auth/login/passkey',
  auth: 'public',
  action: null,
  body: z.object({ passkey: PasskeyAnswerSchema }),
  response: z.object({ status: z.literal('signed_in'), userId: z.string() }),
  summary: 'Sign in with a passkey',
  description:
    'Takes what the browser answers to the request of `POST /v1/auth/login/passkey/options`, and opens a full session without a password or a code. Waits after wrong passwords or codes never hold it up, and it switches kinds of code that were switched off back on. Every refusal is the same 401: an expired or used request, an unknown passkey, one made for another host, or a wrong signature.',
  tags: ['auth'],
});

function siteOf(deps: AuthDeps): PasskeySite {
  const site = passkeySite(deps.publicBaseUrl);
  if (site === null) {
    throw new HttpError('conflict', 'Passkeys need HTTPS and a host name, not an IP address.');
  }
  return site;
}

async function signInChallenge(
  trx: TenantDb,
  { now }: Pick<RequestContext, 'now'>,
): Promise<ChallengeOf> {
  return { purpose: 'sign_in', binding: bindingOf(await restoreMark(trx)), now };
}

function handleFits({ key, userHandle }: ReadAnswer<FoundPasskey>): boolean {
  return userHandle?.equals(uuidBytes(key.userId)) === true;
}

// Before any lock, so only someone with a valid passkey can make a sign-in to that account wait.
async function checkAnswer(
  deps: AuthDeps,
  ctx: RequestContext,
  site: PasskeySite,
  answer: PasskeyAnswer,
): Promise<ReadAnswer<FoundPasskey> | null> {
  const read = await deps.db.withActor(SYSTEM, async (trx) => {
    const of = await signInChallenge(trx, ctx);
    const challenge = (signed: Buffer) => challengeHolds(deps.keys.passkeyChallenge, signed, of);
    return await readAnswer(answer, { site, challenge, find: (id) => lookupPasskey(trx, id) });
  });
  if (read.kind === 'read' && handleFits(read)) return read;
  const reason = read.kind === 'read' ? 'user_handle' : read.reason;
  ctx.logger.info({ reason }, 'passkey sign-in refused');
  return null;
}

async function open(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  { rpId, answer }: { readonly rpId: string; readonly answer: ReadAnswer<FoundPasskey> },
): Promise<string | null> {
  const { userId } = answer.key;
  if ((await lockAccount(trx, userId, rpId)) === null) return null;
  const ctx = underLock(deps, arrived);
  const of = await signInChallenge(trx, ctx);
  if (!challengeHolds(deps.keys.passkeyChallenge, answer.challenge, of)) return null;
  const challenge = await usePasskey(trx, ctx, rpId, answer);
  if (challenge === null) return null;
  await clearWrongCodes(trx, deps.keys.loginAttempt, userId, ['totp', 'recovery_code']);
  return await openSession(trx, deps, ctx, { userId, method: 'passkey', challenge });
}

function bindOptions(deps: AuthDeps) {
  return bindRoute(optionsRoute, async (_input, ctx) => {
    const site = siteOf(deps);
    const of = await deps.db.withActor(SYSTEM, (trx) => signInChallenge(trx, ctx));
    const challenge = issueChallenge(deps.keys.passkeyChallenge, of);
    return { body: { options: await requestOptions(site, challenge) } };
  });
}

function bindSignIn(deps: AuthDeps) {
  return bindRoute(
    signInRoute,
    async ({ body }, ctx) => {
      const site = siteOf(deps);
      const answer = await checkAnswer(deps, ctx, site, body.passkey);
      if (answer === null) throw new HttpError('unauthenticated', REFUSED);
      const { userId } = answer.key;
      const token = await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
        open(trx, deps, ctx, { rpId: site.rpId, answer }),
      );
      if (token === null) throw new HttpError('unauthenticated', REFUSED);
      setSessionCookie(ctx, token);
      return { body: { status: 'signed_in' as const, userId: encodePublicId('user', userId) } };
    },
    { sameOrigin: true },
  );
}

export function passkeySignInRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindOptions(deps), bindSignIn(deps)];
}
