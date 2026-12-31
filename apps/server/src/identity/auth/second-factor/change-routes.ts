import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { enqueueSecurityNotice } from '../../../infrastructure/jobs/security-notice-jobs.ts';
import { recordEvent, requireSession } from '../events.ts';
import { ProofBody } from '../proof-body.ts';
import { setRenewedCookie } from '../renew-session.ts';
import type { AuthDeps } from '../routes.ts';
import { type Factors, secondFactorOf } from './account.ts';
import { mustKeepIt, RemovedSchema, removeFactor } from './factor-change.ts';
import { deleteApp, replaceRecoveryCodes } from './factor-store.ts';
import { provenChange } from './proven-change.ts';

const COUNTED =
  'Needs `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`, or the password and a current code of the authenticator app; a recovery code is not accepted. A refused passkey is 422 at `body.passkey` with `passkey_refused` and is not counted. A wrong password or code, or a missing code, is 422 at `body.password` with `incorrect` and counts towards the five-failure lockout of re-authentication; the fifth revokes this session (401). 409 when the account has nothing to change here: no authenticator app to remove, or no second factor. Password checks of one person run one after another; with 4 waiting, the next gets 429 with `Retry-After`. While codes cannot be checked, one gets 503 `unavailable` and counts nowhere; 409 `conflict` says that the authenticator app has just changed.';

const removeRoute = defineRoute({
  id: 'auth.totp_remove',
  method: 'POST',
  path: '/v1/auth/totp/remove',
  auth: 'session',
  action: SELF_ACTION,
  body: ProofBody,
  response: RemovedSchema,
  idempotency: false,
  summary: 'Remove my authenticator app',
  description: `Signs out every other session of the user and gives this one a new cookie. While a passkey stays, answers ten new recovery codes, which no later call shows again, and voids the old ones; without one the recovery codes go too and the answer is \`null\`. ${COUNTED} 422 with \`second_factor_needed\` when no working second factor would stay for a person who must have one.`,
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

const mustHaveApp = async (_trx: TenantDb, { app }: Factors): Promise<void> => {
  if (app === 'none') throw new HttpError('conflict', 'The account has no authenticator app.');
};

const mustHaveAny = async (_trx: TenantDb, { secondFactor }: Factors): Promise<void> => {
  if (secondFactor === 'none') throw new HttpError('conflict', 'The account has no second factor.');
};

function bindRemove(deps: AuthDeps) {
  return bindRoute(removeRoute, async ({ body }, arrived) => {
    const session = requireSession(arrived);
    const removed = await provenChange(
      deps,
      arrived,
      { session, body, mustExist: mustHaveApp },
      (trx, ctx, { passkeys }) =>
        removeFactor(trx, ctx, deps, {
          ...{ session, factor: 'totp' },
          left: secondFactorOf('none', passkeys),
          remove: () => deleteApp(trx, deps, session.userId),
        }),
    );
    if (removed === null) throw mustKeepIt();
    setRenewedCookie(arrived, removed.renewed);
    return { body: { recoveryCodes: removed.recoveryCodes } };
  });
}

function bindRenew(deps: AuthDeps) {
  return bindRoute(renewRoute, async ({ body }, arrived) => {
    const session = requireSession(arrived);
    const { userId } = session;
    const recoveryCodes = await provenChange(
      deps,
      arrived,
      { session, body, mustExist: mustHaveAny },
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
