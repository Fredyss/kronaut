import { defineRoute } from '@kronaut/contract';
import { encodePublicId, SELF_ACTION } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { passkeySite, rpIdOf } from '../../../infrastructure/passkeys/site.ts';
import { requireSession } from '../events.ts';
import { PasskeyProof, ProofBody, TypedProofBody } from '../proof-body.ts';
import { actorOf } from '../reauth.ts';
import { setRenewedCookie } from '../renew-session.ts';
import type { AuthDeps } from '../routes.ts';
import { type LockedAccount, secondFactorOf } from '../second-factor/account.ts';
import { mustKeepIt, RemovedSchema, removeFactor } from '../second-factor/factor-change.ts';
import { provenChange } from '../second-factor/proven-change.ts';
import { PasskeyName, passkeyName } from './name.ts';
import { deletePasskey, hostOfPasskey, listPasskeys, renamePasskey } from './passkey-store.ts';

const PATH = '/v1/auth/passkeys';
const Params = z.object({ passkeyId: z.string() });

const COUNTED =
  'Needs `passkey`, what the browser answers to `POST /v1/auth/passkey-proof/options`, or `password` and `code`, the current code of the authenticator app. Wrong ones count like failed confirmations, and too many end this session. While codes cannot be checked, one gets 503 `unavailable` and counts nowhere; 409 `conflict` says that the authenticator app has just changed.';

const listRoute = defineRoute({
  id: 'auth.passkeys',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: SELF_ACTION,
  response: z.object({
    host: z.string().nullable(),
    items: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        createdAt: z.iso.datetime(),
        lastUsedAt: z.iso.datetime().nullable(),
        synced: z.boolean(),
        state: z.enum(['counts', 'other_host']),
      }),
    ),
  }),
  summary: 'List my passkeys',
  description:
    'The passkeys of the person, oldest first. One in the state `other_host` was made for another address of this instance and opens nothing here. `synced` says whether the password manager may copy it to other devices. `host` is the address that new passkeys are made for, or `null` when this instance runs on an IP address or without HTTPS, where browsers make none.',
  tags: ['auth'],
});

const renameRoute = defineRoute({
  id: 'auth.passkey_rename',
  method: 'PATCH',
  path: `${PATH}/:passkeyId`,
  auth: 'session',
  action: SELF_ACTION,
  params: Params,
  body: z.union([
    TypedProofBody.extend({ name: PasskeyName }),
    z.strictObject({ ...PasskeyProof, name: PasskeyName }),
  ]),
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Rename a passkey',
  description: `${COUNTED} Changes the name and nothing else.`,
  tags: ['auth'],
});

const removeRoute = defineRoute({
  id: 'auth.passkey_remove',
  method: 'POST',
  path: `${PATH}/:passkeyId/remove`,
  auth: 'session',
  action: SELF_ACTION,
  params: Params,
  body: ProofBody,
  response: RemovedSchema,
  idempotency: false,
  summary: 'Remove a passkey',
  description: `${COUNTED} The passkey may be the one that is removed. Signs out every other session of the user and gives this one a new cookie. While another second factor stays, answers ten new recovery codes, which no later call shows again, and voids the old ones; without one the recovery codes go too and the answer is \`null\`. 422 at \`body\` with \`second_factor_needed\` when no working one would stay for a person who must have one.`,
  tags: ['auth'],
});

function mustBeOwn(userId: string, id: string) {
  return async (trx: TenantDb): Promise<void> => {
    if ((await hostOfPasskey(trx, { userId, id })) === null) {
      throw new HttpError('not_found', 'Not found.');
    }
  };
}

function without({ app, passkeys }: LockedAccount, counts: boolean): LockedAccount['secondFactor'] {
  const { counting, stale } = passkeys;
  return secondFactorOf(app, {
    counting: counts ? counting - 1 : counting,
    stale: counts ? stale : stale - 1,
  });
}

function bindList(deps: AuthDeps) {
  return bindRoute(listRoute, async (_input, ctx) => {
    const session = requireSession(ctx);
    const rows = await deps.db.withActor(actorOf(session), (trx) =>
      listPasskeys(trx, session.userId),
    );
    const here = rpIdOf(deps.publicBaseUrl);
    const items = rows.map((row) => ({
      ...{ id: encodePublicId('passkey', row.id), name: row.name, synced: row.synced },
      createdAt: row.created_at.toISOString(),
      lastUsedAt: row.last_used_at?.toISOString() ?? null,
      state: row.rp_id === here ? ('counts' as const) : ('other_host' as const),
    }));
    return { body: { host: passkeySite(deps.publicBaseUrl)?.rpId ?? null, items } };
  });
}

function bindRename(deps: AuthDeps) {
  return bindRoute(renameRoute, async ({ params, body }, arrived) => {
    const session = requireSession(arrived);
    const id = pathId('passkey', params.passkeyId);
    const name = passkeyName(body.name);
    const mustExist = mustBeOwn(session.userId, id);
    await provenChange(deps, arrived, { session, body, mustExist }, (trx) =>
      renamePasskey(trx, id, name),
    );
    return { body: undefined };
  });
}

function bindRemove(deps: AuthDeps) {
  return bindRoute(removeRoute, async ({ params, body }, arrived) => {
    const session = requireSession(arrived);
    const { userId } = session;
    const id = pathId('passkey', params.passkeyId);
    const removed = await provenChange(
      deps,
      arrived,
      { session, body, mustExist: mustBeOwn(userId, id) },
      async (trx, ctx, account) => {
        const counts = (await hostOfPasskey(trx, { userId, id })) === rpIdOf(deps.publicBaseUrl);
        return await removeFactor(trx, ctx, deps, {
          ...{ session, factor: 'passkey', left: without(account, counts) },
          remove: () => deletePasskey(trx, id),
        });
      },
    );
    if (removed === null) throw mustKeepIt();
    setRenewedCookie(arrived, removed.renewed);
    return { body: { recoveryCodes: removed.recoveryCodes } };
  });
}

export function passkeyManageRoutes(deps: AuthDeps): BoundRoute[] {
  return [bindList(deps), bindRename(deps), bindRemove(deps)];
}
