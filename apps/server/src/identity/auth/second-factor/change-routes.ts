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
import { isInstanceAdmin } from '../instance-admins.ts';
import { readUser } from '../profile.ts';
import { oneProofAtATime, ProofBody, readProof } from '../proof.ts';
import { actorOf, factorsBeforeLock, lockForSession, refuseProof } from '../reauth.ts';
import { renewSession, setRenewedCookie } from '../renew-session.ts';
import type { AuthDeps } from '../routes.ts';
import { readClosedWorkspaces, readUserWorkspaces } from '../store.ts';
import type { LockedAccount } from './account.ts';
import { deleteFactor, endSetupRight, replaceRecoveryCodes } from './factor-store.ts';
import { proofError, type Refusal } from './proof-error.ts';
import { needsSecondFactor } from './state.ts';

const COUNTED =
  'Needs `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`, or the password and a current code of the authenticator app; a recovery code is not accepted. A refused passkey is 422 at `body.passkey` with `passkey_refused` and is not counted. A wrong password or code, or a missing code, is 422 at `body.password` with `incorrect` and counts towards the five-failure lockout of re-authentication; the fifth revokes this session (401). 409 when the account has nothing to change here: no authenticator app to remove, or no second factor. Password checks of one person run one after another; with 4 waiting, the next gets 429 with `Retry-After`.';

const removeRoute = defineRoute({
  id: 'auth.totp_remove',
  method: 'POST',
  path: '/v1/auth/totp/remove',
  auth: 'session',
  action: SELF_ACTION,
  body: ProofBody,
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Remove my authenticator app',
  description: `Removes the app and the recovery codes, signs every other session of the user out and gives this one a new cookie. ${COUNTED} 422 with \`second_factor_needed\` for a person who must have a second factor.`,
  tags: ['auth'],
});

const renewRoute = defineRoute({
  id: 'auth.recovery_codes',
  method: 'POST',
  path: '/v1/auth/recovery-codes',
  auth: 'session',
  action: SELF_ACTION,
  body: ProofBody,
  response: z.object({ recoveryCodes: z.array(z.string()) }),
  idempotency: false,
  summary: 'Make new recovery codes',
  description: `Answers ten new recovery codes, which no later call shows again; the old ones stop working. ${COUNTED}`,
  tags: ['auth'],
});

type Needs = 'app' | 'secondFactor';

const MISSING: Readonly<Record<Needs, string>> = {
  app: 'The account has no authenticator app.',
  secondFactor: 'The account has no second factor.',
};

type Change<T> = (trx: TenantDb, ctx: RequestContext) => Promise<T>;

async function proven<T>(
  deps: AuthDeps,
  arrived: RequestContext,
  {
    session,
    body,
    needs,
  }: {
    readonly session: SessionInfo;
    readonly body: z.output<typeof ProofBody>;
    readonly needs: Needs;
  },
  change: Change<T>,
): Promise<T> {
  const mustHave = (account: Pick<LockedAccount, Needs>) => {
    if (account[needs] === 'none') throw new HttpError('conflict', MISSING[needs]);
  };
  const proof = await readProof(deps, arrived, session, body);
  mustHave(await factorsBeforeLock(deps, session));
  const result = await oneProofAtATime(session.userId, () =>
    deps.db.withActor(
      actorOf(session),
      async (trx): Promise<{ readonly refusal: Refusal } | { readonly done: T }> => {
        const account = await lockForSession(trx, deps, session);
        const ctx = underLock(deps, arrived);
        mustHave(account);
        const refusal = await refuseProof(trx, ctx, deps, { account, session, proof });
        return refusal === null ? { done: await change(trx, ctx) } : { refusal };
      },
    ),
  );
  if ('refusal' in result) throw proofError(result.refusal);
  return result.done;
}

// An owner can open a closed workspace again, so it counts like an open one.
async function mustKeepIt(trx: TenantDb, deps: AuthDeps, userId: string): Promise<boolean> {
  const user = await readUser(trx, userId);
  const admin = isInstanceAdmin(deps.instanceAdmins, user?.email ?? null);
  if (needsSecondFactor(await readUserWorkspaces(trx, userId), admin)) return true;
  return (await readClosedWorkspaces(trx, userId)).length > 0;
}

function bindRemove(deps: AuthDeps) {
  return bindRoute(removeRoute, async ({ body }, arrived) => {
    const session = requireSession(arrived);
    const { userId, sessionId } = session;
    const removed = await proven(
      deps,
      arrived,
      { session, body, needs: 'app' },
      async (trx, ctx) => {
        if (await mustKeepIt(trx, deps, userId)) return null;
        await deleteFactor(trx, deps, userId);
        await endSetupRight(trx, ctx, sessionId, { proven: null });
        await recordEvent(trx, ctx, { kind: 'user.second_factor_removed', userId, detail: {} });
        const queuedAt = ctx.now.toString();
        await enqueueSecurityNotice(trx, { userId, notice: 'second_factor_removed', queuedAt });
        return await renewSession(trx, deps.keys.session, session);
      },
    );
    if (removed !== null) {
      setRenewedCookie(arrived, removed);
      return { body: undefined };
    }
    throw new HttpError('unprocessable', 'This person must have a second factor.', {
      details: [{ path: 'body', code: 'second_factor_needed' }],
    });
  });
}

function bindRenew(deps: AuthDeps) {
  return bindRoute(renewRoute, async ({ body }, arrived) => {
    const session = requireSession(arrived);
    const { userId } = session;
    const recoveryCodes = await proven(
      deps,
      arrived,
      { session, body, needs: 'secondFactor' },
      async (trx, ctx) => {
        const codes = await replaceRecoveryCodes(trx, deps, userId);
        await recordEvent(trx, ctx, { kind: 'user.recovery_codes_renewed', userId, detail: {} });
        const queuedAt = ctx.now.toString();
        await enqueueSecurityNotice(trx, { userId, notice: 'recovery_codes_renewed', queuedAt });
        return codes;
      },
    );
    return { body: { recoveryCodes } };
  });
}

export function secondFactorChangeRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindRemove(deps), bindRenew(deps)];
}
