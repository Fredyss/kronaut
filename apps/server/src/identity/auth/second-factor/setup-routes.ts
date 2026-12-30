import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import {
  type BoundRoute,
  bindRoute,
  type RequestContext,
  type SessionInfo,
} from '../../../base/http/request.ts';
import { enqueueSecurityNotice } from '../../../infrastructure/jobs/security-notice-jobs.ts';
import { recordEvent, requireSession, underLock } from '../events.ts';
import { readUser } from '../profile.ts';
import {
  isGiven,
  NO_PROOF,
  oneProofAtATime,
  PasskeyProof,
  type Proof,
  readProof,
} from '../proof.ts';
import { actorOf, factorsBeforeLock, lockForSession, refuseProof } from '../reauth.ts';
import { type RenewedSession, renewSession, setRenewedCookie } from '../renew-session.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from '../routes.ts';
import type { LockedAccount } from './account.ts';
import { CODE_MAX_LENGTH } from './codes.ts';
import { endSetupRight, storeFactor } from './factor-store.ts';
import { type Ground, readSetup, SETUP_MAX_LENGTH, startSetup } from './pending-setup.ts';
import { proofError, type Refusal } from './proof-error.ts';
import { setupRightUntil } from './state.ts';
import { matchingStep } from './totp.ts';

const startRoute = defineRoute({
  id: 'auth.totp_start',
  method: 'POST',
  path: '/v1/auth/totp/start',
  auth: 'session',
  action: SELF_ACTION,
  body: z.union([
    z.strictObject({
      password: z.string().max(LOGIN_PASSWORD_MAX_LENGTH).optional(),
      code: z.string().max(CODE_MAX_LENGTH).optional(),
    }),
    z.strictObject(PasskeyProof),
  ]),
  response: z.object({ secret: z.string(), uri: z.string(), setup: z.string() }),
  idempotency: false,
  summary: 'Start setting up an authenticator app',
  description:
    'Answers a new secret and stores nothing. A first app needs a session that a setup link or a first password opened within the last 15 minutes: otherwise 403 with `setup_link_needed`. With a second factor it needs `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`, or `password` and `code`, or a session that a recovery code opened within the last 15 minutes: without any of them 422 at `body` with `proof_needed`. A refused passkey is 422 at `body.passkey` with `passkey_refused` and is not counted. A wrong password or code is 422 at `body.password` and counts towards the five-failure lockout of re-authentication; the fifth revokes this session (401). Password checks of one person run one after another; with 4 waiting, the next gets 429 with `Retry-After`. Send `setup` back to `POST /v1/auth/totp/confirm` within 10 minutes.',
  tags: ['auth'],
});

const confirmRoute = defineRoute({
  id: 'auth.totp_confirm',
  method: 'POST',
  path: '/v1/auth/totp/confirm',
  auth: 'session',
  action: SELF_ACTION,
  body: z.object({
    setup: z.string().max(SETUP_MAX_LENGTH),
    code: z.string().min(1).max(CODE_MAX_LENGTH),
  }),
  response: z.object({ recoveryCodes: z.array(z.string()) }),
  idempotency: false,
  summary: 'Finish setting up an authenticator app',
  description:
    'Takes `setup` from `POST /v1/auth/totp/start` and the code that the new app shows. Answers ten new recovery codes, which no later call shows again. Every other session of the user is signed out, and this one gets a new cookie. 422 at `body.code`: `incorrect` for a wrong code, which can be tried again, or `setup_expired` when the setup has to start again.',
  tags: ['auth'],
});

type Started =
  | { readonly kind: 'started'; readonly secret: string; readonly uri: string; setup: string }
  | { readonly kind: 'refused'; readonly refusal: Refusal };

type Confirmed =
  | {
      readonly kind: 'confirmed';
      readonly recoveryCodes: string[];
      readonly renewed: RenewedSession;
    }
  | { readonly kind: 'incorrect' | 'setup_expired' };

function appAddress(publicBaseUrl: string, email: string, secret: string): string {
  const issuer = `Kronaut (${new URL(publicBaseUrl).hostname})`;
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
  const settings = `issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  return `otpauth://totp/${label}?secret=${secret}&${settings}`;
}

async function groundFor(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  wanted: { readonly account: LockedAccount; readonly session: SessionInfo; readonly proof: Proof },
): Promise<Ground | Refusal> {
  const { account, session, proof } = wanted;
  const hasFactor = account.secondFactor !== 'none';
  const until = await setupRightUntil(trx, session.sessionId, { hasFactor, now: ctx.now });
  const given = isGiven(proof);
  if (until !== null && !(hasFactor && given)) return 'right';
  if (!hasFactor) {
    throw new HttpError('forbidden', 'Setting up a second factor needs a setup link.', {
      details: [{ path: 'authorization', code: 'setup_link_needed' }],
    });
  }
  if (!given) {
    throw new HttpError('unprocessable', 'Confirm with a passkey, or with password and code.', {
      details: [{ path: 'body', code: 'proof_needed' }],
    });
  }
  return (await refuseProof(trx, ctx, deps, wanted)) ?? 'proof';
}

async function start(
  deps: AuthDeps,
  arrived: RequestContext,
  session: SessionInfo,
  proof: Proof,
): Promise<Started> {
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    const ground = await groundFor(trx, ctx, deps, { account, session, proof });
    if (typeof ground !== 'string') return { kind: 'refused', refusal: ground };
    const user = await readUser(trx, session.userId);
    const of = { account, sessionId: session.sessionId, now: ctx.now };
    const { secret, setup } = await startSetup(trx, deps.keys.totpSetup, of, ground);
    const uri = appAddress(deps.publicBaseUrl, user?.email ?? '', secret);
    return { kind: 'started', secret, uri, setup };
  });
}

async function confirm(
  deps: AuthDeps,
  arrived: RequestContext,
  session: SessionInfo,
  { setup, code }: { readonly setup: string; readonly code: string },
): Promise<Confirmed> {
  const { userId, sessionId } = session;
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    const { now } = ctx;
    const pending = await readSetup(trx, deps.keys.totpSetup, { account, sessionId, now }, setup);
    if (pending === null) return { kind: 'setup_expired' };
    const hasFactor = account.secondFactor !== 'none';
    const { seed, ground } = pending;
    const allowed =
      ground === 'proof'
        ? hasFactor
        : (await setupRightUntil(trx, sessionId, { hasFactor, now })) !== null;
    if (!allowed) {
      return { kind: 'setup_expired' };
    }
    const step = matchingStep(seed, { code, now, lastStep: null });
    if (step === null) return { kind: 'incorrect' };
    const recoveryCodes = await storeFactor(trx, deps, { userId, seed, step });
    seed.fill(0);
    await endSetupRight(trx, ctx, sessionId, {
      proven: !hasFactor || ground === 'proof' ? 'totp' : null,
    });
    const change = account.app !== 'none' ? 'second_factor_replaced' : 'second_factor_added';
    await recordEvent(trx, ctx, { kind: `user.${change}`, userId, detail: {} });
    await enqueueSecurityNotice(trx, { userId, notice: change, queuedAt: now.toString() });
    const renewed = await renewSession(trx, deps.keys.session, session);
    return { kind: 'confirmed', recoveryCodes, renewed };
  });
}

function bindStart(deps: AuthDeps) {
  return bindRoute(startRoute, async ({ body }, ctx) => {
    const session = requireSession(ctx);
    const sent = await readProof(deps, ctx, session, body);
    const { secondFactor } = await factorsBeforeLock(deps, session);
    // Without a second factor nothing sent is checked: the right alone decides.
    const proof = secondFactor === 'none' ? NO_PROOF : sent;
    const run = () => start(deps, ctx, session, proof);
    const result = await (isGiven(proof) ? oneProofAtATime(session.userId, run) : run());
    if (result.kind === 'refused') throw proofError(result.refusal);
    const { secret, uri, setup } = result;
    return { body: { secret, uri, setup } };
  });
}

function bindConfirm(deps: AuthDeps) {
  return bindRoute(confirmRoute, async ({ body }, ctx) => {
    const result = await confirm(deps, ctx, requireSession(ctx), body);
    if (result.kind === 'confirmed') {
      setRenewedCookie(ctx, result.renewed);
      return { body: { recoveryCodes: result.recoveryCodes } };
    }
    const message =
      result.kind === 'incorrect'
        ? 'The code is incorrect.'
        : 'The setup has expired: start again.';
    throw new HttpError('unprocessable', message, {
      details: [{ path: 'body.code', code: result.kind }],
    });
  });
}

export function setupRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindStart(deps), bindConfirm(deps)];
}
