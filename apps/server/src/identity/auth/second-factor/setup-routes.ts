import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION } from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { askBroker } from '../../../base/broker/ask.ts';
import { HttpError } from '../../../base/http/errors.ts';
import {
  type BoundRoute,
  bindRoute,
  type RequestContext,
  type SessionInfo,
} from '../../../base/http/request.ts';
import { requireSession, underLock } from '../events.ts';
import { readUser } from '../profile.ts';
import { SetupProof } from '../proof-body.ts';
import { actorOf, lockForSession } from '../reauth.ts';
import { setRenewedCookie } from '../renew-session.ts';
import type { AuthDeps } from '../routes.ts';
import { askInLine } from './checked-code.ts';
import { CODE_MAX_LENGTH } from './codes.ts';
import { type Added, settleAdded } from './factor-change.ts';
import { storeApp } from './factor-store.ts';
import { groundOf, issueSetup, readSetup, SETUP_MAX_LENGTH } from './pending-setup.ts';
import { groundHolds, startOnGround } from './setup-ground.ts';
import { stepCounts } from './totp.ts';

const startRoute = defineRoute({
  id: 'auth.totp_start',
  method: 'POST',
  path: '/v1/auth/totp/start',
  auth: 'session',
  action: SELF_ACTION,
  body: SetupProof,
  response: z.object({ secret: z.string(), uri: z.string(), setup: z.string() }),
  idempotency: false,
  summary: 'Start setting up an authenticator app',
  description:
    'Answers a new secret, which counts for nothing until it is confirmed. A first app needs a session that a setup link or a first password opened within the last 15 minutes: otherwise 403 with `setup_link_needed`. With a second factor it needs `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`, or `password` and `code`, or a session that a recovery code opened within the last 15 minutes: without any of them 422 at `body` with `proof_needed`. A refused passkey is 422 at `body.passkey` with `passkey_refused` and is not counted. A wrong password or code is 422 at `body.password` and counts towards the five-failure lockout of re-authentication; the fifth revokes this session (401). Password checks of one person run one after another, and so do the requests of one session here; with 4 waiting, the next gets 429 with `Retry-After`. 503 `unavailable` when no secret can be made or no code checked at the moment; nothing is counted then; 409 `conflict` says that the authenticator app has just changed. Send `setup` back to `POST /v1/auth/totp/confirm` within 10 minutes.',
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
  response: z.object({ recoveryCodes: z.array(z.string()).nullable() }),
  idempotency: false,
  summary: 'Finish setting up an authenticator app',
  description:
    'Takes `setup` from `POST /v1/auth/totp/start` and the code that the new app shows. The first second factor of an account, and an app in place of the old one, answer ten new recovery codes, which no later call shows again, sign out every other session and give this one a new cookie. An app beside a passkey answers `null` and ends no session. 422 at `body.code`: `incorrect` for a wrong code, which can be tried again, or `setup_expired` when the setup has to start again. 503 `unavailable` while no code can be checked: the same setup can be sent again. Codes of one session are checked one after another; with 4 waiting, the next gets 429 with `Retry-After`.',
  tags: ['auth'],
});

type Confirmed =
  ({ readonly kind: 'confirmed' } & Added) | { readonly kind: 'incorrect' | 'setup_expired' };

function appAddress(publicBaseUrl: string, email: string, secret: string): string {
  const issuer = `Kronaut (${new URL(publicBaseUrl).hostname})`;
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
  const settings = `issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  return `otpauth://totp/${label}?secret=${secret}&${settings}`;
}

async function confirm(
  deps: AuthDeps,
  arrived: RequestContext,
  session: SessionInfo,
  { setup, code }: { readonly setup: string; readonly code: string },
): Promise<Confirmed> {
  const { userId, sessionId } = session;
  const readAt = (now: Temporal.Instant) => readSetup(deps.keys.totpSetup, { userId, now }, setup);
  const pending = readAt(arrived.now);
  if (pending === null) return { kind: 'setup_expired' };
  const { seedId } = pending;
  const ask = () => askBroker(deps.broker, 'totp.check', { userId, seedId, code });
  const { step } = await askInLine(sessionId, ask);
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    const { now } = ctx;
    const ground =
      readAt(now) === null ? null : await groundOf(trx, { account, sessionId }, pending);
    if (ground === null || !(await groundHolds(trx, session, ctx, { account, ground }))) {
      return { kind: 'setup_expired' };
    }
    if (step === null || !stepCounts(step, { now, lastStep: null })) return { kind: 'incorrect' };
    await storeApp(trx, deps, { userId, seedId, step });
    const change = account.app === 'none' ? 'app_added' : 'app_replaced';
    return {
      kind: 'confirmed',
      ...(await settleAdded(trx, ctx, deps, { account, session, ground, change })),
    };
  });
}

function bindStart(deps: AuthDeps) {
  return bindRoute(startRoute, async ({ body }, arrived) => {
    const session = requireSession(arrived);
    const { userId, sessionId } = session;
    const prepare = () => askBroker(deps.broker, 'totp.start', { userId });
    const started = await startOnGround(
      deps,
      arrived,
      { session, body, prepare, asksBroker: true },
      async (trx, { now }, { account, ground, prepared: { seedId, secret } }) => {
        const user = await readUser(trx, userId);
        const of = { account, sessionId };
        const setup = await issueSetup(trx, deps.keys.totpSetup, of, { ground, seedId, now });
        return { secret, uri: appAddress(deps.publicBaseUrl, user?.email ?? '', secret), setup };
      },
    );
    return { body: started };
  });
}

function bindConfirm(deps: AuthDeps) {
  return bindRoute(confirmRoute, async ({ body }, ctx) => {
    const result = await confirm(deps, ctx, requireSession(ctx), body);
    if (result.kind === 'confirmed') {
      if (result.renewed !== null) setRenewedCookie(ctx, result.renewed);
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
