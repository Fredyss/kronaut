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
import {
  type PasskeyAnswer,
  type ReadAnswer,
  readAnswer,
} from '../../../infrastructure/passkeys/answer.ts';
import {
  OwnPasskeyRequestSchema,
  ownRequestOptions,
} from '../../../infrastructure/passkeys/request.ts';
import { passkeySite, rpIdOf } from '../../../infrastructure/passkeys/site.ts';
import { requireSession } from '../events.ts';
import {
  type ChallengeOf,
  challengeHolds,
  issueChallenge,
} from '../one-time-tokens/passkey-challenge.ts';
import { bindingOf, uuidBytes } from '../one-time-tokens/signed-token.ts';
import type { AuthDeps } from '../routes.ts';
import { accountBinding, type LockedAccount } from '../second-factor/account.ts';
import { countingPasskeys, type FoundPasskey, readPasskey } from './passkey-store.ts';
import { recordPasskeyUsed, usePasskey } from './use-passkey.ts';

export type CheckedPasskey = ReadAnswer<FoundPasskey>;

type Holder = Pick<LockedAccount, 'userId' | 'passwordHash'>;

const optionsRoute = defineRoute({
  id: 'auth.passkey_proof_options',
  method: 'POST',
  path: '/v1/auth/passkey-proof/options',
  auth: 'session',
  action: SELF_ACTION,
  response: z.object({ options: OwnPasskeyRequestSchema }),
  idempotency: false,
  summary: 'Start confirming with a passkey',
  description:
    'Answers the request that the browser shows to the person, good for 5 minutes and one confirmation in this session. A password or factor change ends it early. Send what the browser answers as `passkey` to the route that asks for proof. 409 when no passkey of the person works at this address.',
  tags: ['auth'],
});

async function confirmChallenge(
  trx: TenantDb,
  holder: Holder,
  { sessionId, now }: { readonly sessionId: string } & Pick<RequestContext, 'now'>,
): Promise<ChallengeOf> {
  const state = (await accountBinding(trx, holder)).toString('hex');
  return { purpose: 'confirm', binding: bindingOf([state, sessionId].join('|')), now };
}

async function readHolder(trx: TenantDb, userId: string): Promise<Holder> {
  const row = await trx
    .selectFrom('users')
    .select('password_hash')
    .where('id', '=', userId)
    .executeTakeFirst();
  return { userId, passwordHash: row?.password_hash ?? null };
}

// Before any lock, like at sign-in. A browser may leave the user handle out when the request listed the passkeys.
export async function checkPasskey(
  deps: AuthDeps,
  ctx: RequestContext,
  { userId, sessionId }: SessionInfo,
  answer: PasskeyAnswer,
): Promise<CheckedPasskey | null> {
  const site = passkeySite(deps.publicBaseUrl);
  if (site === null) return null;
  const read = await deps.db.withActor({ kind: 'user', id: userId }, async (trx) => {
    const of = await confirmChallenge(trx, await readHolder(trx, userId), {
      sessionId,
      now: ctx.now,
    });
    const challenge = (signed: Buffer) => challengeHolds(deps.keys.passkeyChallenge, signed, of);
    const find = async (credentialId: Buffer) => {
      const own = await readPasskey(trx, { userId, credentialId, rpId: site.rpId });
      return own === null ? null : { userId, publicKey: own.publicKey };
    };
    return await readAnswer(answer, { site, challenge, find });
  });
  const handleFits = read.kind === 'read' && (read.userHandle?.equals(uuidBytes(userId)) ?? true);
  if (handleFits) return read;
  const reason = read.kind === 'read' ? 'user_handle' : read.reason;
  ctx.logger.info({ reason }, 'passkey confirmation refused');
  return null;
}

// Needs the locks on the account and the session; a refusal may have written an event, so the caller must commit.
export async function provePasskey(
  trx: TenantDb,
  ctx: RequestContext,
  { keys, publicBaseUrl }: AuthDeps,
  {
    account,
    session: { sessionId },
    checked,
  }: {
    readonly account: LockedAccount;
    readonly session: SessionInfo;
    readonly checked: CheckedPasskey;
  },
): Promise<boolean> {
  const of = await confirmChallenge(trx, account, { sessionId, now: ctx.now });
  if (!challengeHolds(keys.passkeyChallenge, checked.challenge, of)) return false;
  const challenge = await usePasskey(trx, ctx, rpIdOf(publicBaseUrl), checked);
  if (challenge === null) return false;
  await recordPasskeyUsed(trx, ctx, { userId: account.userId, sessionId, challenge });
  return true;
}

export function passkeyProofRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(optionsRoute, async (_input, ctx) => {
      const { userId, sessionId } = requireSession(ctx);
      const site = passkeySite(deps.publicBaseUrl);
      const { own, of } = await deps.db.withActor({ kind: 'user', id: userId }, async (trx) => ({
        own: site === null ? [] : await countingPasskeys(trx, userId, site.rpId),
        of: await confirmChallenge(trx, await readHolder(trx, userId), {
          sessionId,
          now: ctx.now,
        }),
      }));
      if (site === null || own.length === 0) {
        throw new HttpError('conflict', 'The account has no passkey that works at this address.');
      }
      const challenge = issueChallenge(deps.keys.passkeyChallenge, of);
      return { body: { options: await ownRequestOptions(site, challenge, own) } };
    }),
  ];
}
