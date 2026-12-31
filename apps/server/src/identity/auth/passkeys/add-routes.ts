import { defineRoute } from '@kronaut/contract';
import { encodePublicId, SELF_ACTION } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import {
  type BoundRoute,
  bindRoute,
  type RequestContext,
  type SessionInfo,
} from '../../../base/http/request.ts';
import {
  type NewPasskey,
  type NewPasskeyAnswer,
  NewPasskeyAnswerSchema,
  readNewPasskey,
} from '../../../infrastructure/passkeys/new-passkey.ts';
import {
  creationOptions,
  NewPasskeyRequestSchema,
} from '../../../infrastructure/passkeys/request.ts';
import type { PasskeySite } from '../../../infrastructure/passkeys/site.ts';
import { requireSession, underLock } from '../events.ts';
import {
  type ChallengeOf,
  challengeHolds,
  issueChallenge,
} from '../one-time-tokens/passkey-challenge.ts';
import { uuidBytes } from '../one-time-tokens/signed-token.ts';
import { readUser } from '../profile.ts';
import { SetupProof } from '../proof-body.ts';
import { actorOf, lockForSession } from '../reauth.ts';
import { setRenewedCookie } from '../renew-session.ts';
import type { AuthDeps } from '../routes.ts';
import type { Factors } from '../second-factor/account.ts';
import { type Added, settleAdded } from '../second-factor/factor-change.ts';
import { type Ground, groundHolds, startOnGround } from '../second-factor/setup-ground.ts';
import { addChallenge, type Holder, readHolder } from './account-challenge.ts';
import { PasskeyName, passkeyName } from './name.ts';
import { siteOf } from './passkey-site.ts';
import { countingPasskeys, storePasskey } from './passkey-store.ts';

const MAX_COUNTING = 10;

const optionsRoute = defineRoute({
  id: 'auth.passkey_options',
  method: 'POST',
  path: '/v1/auth/passkeys/options',
  auth: 'session',
  action: SELF_ACTION,
  body: SetupProof,
  response: z.object({ options: NewPasskeyRequestSchema }),
  idempotency: false,
  summary: 'Start adding a passkey',
  description:
    'Answers the request that the browser shows to the person, good for 5 minutes in this session, and stores nothing. An account without a second factor sends no proof and needs a session with the 15-minute right that a setup link gives, else 403 with `setup_link_needed`. An account with one sends `passkey`, or `password` and `code`, unless this session was opened with a recovery code in the last 15 minutes; without either 422 at `body` with `proof_needed`. 409 at `body` with `passkey_limit` for an eleventh passkey, or with `passkey_no_host` when this instance runs on an IP address or without HTTPS. While codes cannot be checked, one gets 503 `unavailable` and counts nowhere; 409 `conflict` says that the authenticator app has just changed. Password checks of one person run one after another; with 4 waiting, the next gets 429 with `Retry-After`.',
  tags: ['auth'],
});

const addRoute = defineRoute({
  id: 'auth.passkey_add',
  method: 'POST',
  path: '/v1/auth/passkeys',
  auth: 'session',
  action: SELF_ACTION,
  body: z.object({ passkey: NewPasskeyAnswerSchema, name: PasskeyName }),
  response: z.object({ id: z.string(), recoveryCodes: z.array(z.string()).nullable() }),
  idempotency: false,
  summary: 'Finish adding a passkey',
  description:
    'Takes what the browser answers to the request of `POST /v1/auth/passkeys/options`. The first second factor of an account answers ten recovery codes, which no later call shows again, signs out every other session and gives this one a new cookie. One beside another answers `null` and ends no session. 422 at `body.passkey`: `setup_expired` when it has to start again, `passkey_unsupported` for a kind of key that was not offered, or `passkey_refused`. 409 as for the options.',
  tags: ['auth'],
});

type AddRefusal = 'setup_expired' | 'passkey_unsupported' | 'passkey_refused';

const REFUSALS: Readonly<Record<AddRefusal, string>> = {
  setup_expired: 'The setup has expired: start again.',
  passkey_unsupported: 'The device made a kind of passkey that Kronaut does not accept.',
  passkey_refused: "That passkey can't be added.",
};

const REASONS = {
  challenge: 'setup_expired',
  unsupported: 'passkey_unsupported',
  invalid: 'passkey_refused',
} as const;

function mustHaveRoom({ passkeys }: Factors): void {
  if (passkeys.counting < MAX_COUNTING) return;
  throw new HttpError('conflict', `An account can have at most ${MAX_COUNTING} passkeys.`, {
    details: [{ path: 'body', code: 'passkey_limit' }],
  });
}

function bindOptions(deps: AuthDeps) {
  return bindRoute(optionsRoute, async ({ body }, arrived) => {
    const site = siteOf(deps);
    const session = requireSession(arrived);
    const { userId, sessionId } = session;
    const options = await startOnGround(
      deps,
      arrived,
      { session, body, mayStart: mustHaveRoom, prepare: async () => null, asksBroker: false },
      async (trx, { now }, { account, ground }) => {
        const of = await addChallenge(trx, account, { sessionId, now, ground });
        const user = await readUser(trx, userId);
        return creationOptions(site, issueChallenge(deps.keys.passkeyChallenge, of), {
          handle: uuidBytes(userId),
          name: user?.email ?? '',
          own: await countingPasskeys(trx, userId, site.rpId),
        });
      },
    );
    return { body: { options } };
  });
}

type Outcome =
  | ({ readonly kind: 'added'; readonly id: string } & Added)
  | { readonly kind: 'refused'; readonly reason: AddRefusal };

// Tells what allowed the setup to start, or null for a challenge that isn't one of this session or has ended.
async function groundReader(
  trx: TenantDb,
  { keys }: AuthDeps,
  holder: Holder,
  { sessionId, now }: Pick<SessionInfo, 'sessionId'> & Pick<RequestContext, 'now'>,
): Promise<(challenge: Buffer) => Ground | null> {
  const proof = await addChallenge(trx, holder, { sessionId, now, ground: 'proof' });
  const right = await addChallenge(trx, holder, { sessionId, now, ground: 'right' });
  const holds = (challenge: Buffer, of: ChallengeOf) =>
    challengeHolds(keys.passkeyChallenge, challenge, of);
  return (challenge) => {
    if (holds(challenge, proof)) return 'proof';
    return holds(challenge, right) ? 'right' : null;
  };
}

// Before any lock, like every other check of a passkey.
async function readAnswer(
  deps: AuthDeps,
  { now }: RequestContext,
  { userId, sessionId }: SessionInfo,
  { site, passkey }: { readonly site: PasskeySite; readonly passkey: NewPasskeyAnswer },
) {
  const groundOf = await deps.db.withActor({ kind: 'user', id: userId }, async (trx) =>
    groundReader(trx, deps, await readHolder(trx, userId), { sessionId, now }),
  );
  return await readNewPasskey(passkey, { site, challenge: (signed) => groundOf(signed) !== null });
}

async function add(
  deps: AuthDeps,
  arrived: RequestContext,
  session: SessionInfo,
  { passkey, name, rpId }: Readonly<Record<'name' | 'rpId', string>> & { passkey: NewPasskey },
): Promise<Outcome> {
  const { userId, sessionId } = session;
  return await deps.db.withActor(actorOf(session), async (trx) => {
    const account = await lockForSession(trx, deps, session);
    const ctx = underLock(deps, arrived);
    const groundOf = await groundReader(trx, deps, account, { sessionId, now: ctx.now });
    const ground = groundOf(passkey.challenge);
    if (ground === null || !(await groundHolds(trx, session, ctx, { account, ground }))) {
      return { kind: 'refused', reason: 'setup_expired' };
    }
    mustHaveRoom(account);
    const id = await storePasskey(trx, { userId, rpId, name }, passkey);
    if (id === null) return { kind: 'refused', reason: 'passkey_refused' };
    const wanted = { account, session, ground, change: 'passkey_added' } as const;
    return { kind: 'added', id, ...(await settleAdded(trx, ctx, deps, wanted)) };
  });
}

function addRefused(reason: AddRefusal): HttpError {
  return new HttpError('unprocessable', REFUSALS[reason], {
    details: [{ path: 'body.passkey', code: reason }],
  });
}

function bindAdd(deps: AuthDeps) {
  return bindRoute(addRoute, async ({ body }, ctx) => {
    const site = siteOf(deps);
    const session = requireSession(ctx);
    const name = passkeyName(body.name);
    const passkey = await readAnswer(deps, ctx, session, { site, passkey: body.passkey });
    if (passkey.kind === 'refused') {
      ctx.logger.info({ reason: passkey.reason }, 'new passkey refused');
      throw addRefused(REASONS[passkey.reason]);
    }
    const added = await add(deps, ctx, session, { passkey, name, rpId: site.rpId });
    if (added.kind === 'refused') throw addRefused(added.reason);
    if (added.renewed !== null) setRenewedCookie(ctx, added.renewed);
    const { id, recoveryCodes } = added;
    return { body: { id: encodePublicId('passkey', id), recoveryCodes } };
  });
}

export function passkeyAddRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindOptions(deps), bindAdd(deps)];
}
