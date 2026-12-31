import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext, SessionInfo } from '../../base/http/request.ts';
import { createWaitingLines } from '../../base/http/waiting-lines.ts';
import type { PasskeyAnswer } from '../../infrastructure/passkeys/answer.ts';
import { type CheckedPasskey, checkPasskey, provePasskey } from './passkeys/prove-passkey.ts';
import { verifyPassword } from './password.ts';
import type { AuthDeps } from './routes.ts';
import type { LockedAccount } from './second-factor/account.ts';
import { clearWrongCodes, countWrongCode } from './second-factor/attempts.ts';
import { appChanged, type CheckedCode, checkCode } from './second-factor/checked-code.ts';
import { useCode } from './second-factor/codes.ts';
import { PASSKEY_REFUSED, proofError } from './second-factor/proof-error.ts';

const WRONG_PASSWORD = 'The password is incorrect.';
const WRONG_PASSWORD_OR_CODE = 'The password or the code is incorrect.';

const MAX_WAITING_PER_PERSON = 4;
const RETRY_AFTER_SECONDS = 5;

export const oneProofAtATime = createWaitingLines({
  maxWaiting: MAX_WAITING_PER_PERSON,
  refusal: () =>
    new HttpError('rate_limited', 'Too many requests. Try again later.', {
      retryAfterSeconds: RETRY_AFTER_SECONDS,
    }),
});

interface TypedProof {
  readonly kind: 'typed';
  readonly password: string;
  readonly code: string | undefined;
  readonly checked: CheckedCode | null;
}

export type Proof = TypedProof | { readonly kind: 'passkey'; readonly checked: CheckedPasskey };

export interface SentProof {
  readonly password?: string | undefined;
  readonly code?: string | undefined;
  readonly passkey?: PasskeyAnswer | undefined;
}

export const NO_PROOF: Proof = { kind: 'typed', password: '', code: undefined, checked: null };

function hasCode(code: string | undefined): code is string {
  return code !== undefined && code !== '';
}

export function isGiven(proof: Proof): boolean {
  return proof.kind === 'passkey' || proof.password !== '' || proof.code !== undefined;
}

// Throws for a passkey that is refused before any lock, where nothing was written that has to stay, and when the broker
// can't check a code. Call it before joining the line, as every refusal that isn't counted: it could keep the person's
// own confirmations out for free.
export async function readProof(
  deps: AuthDeps,
  ctx: RequestContext,
  session: SessionInfo,
  { password = '', code, passkey }: SentProof,
): Promise<Proof> {
  if (passkey === undefined) {
    const checked = hasCode(code) ? await checkCode(deps, session.userId, code) : null;
    return { kind: 'typed', password, code, checked };
  }
  const checked = await checkPasskey(deps, ctx, session, passkey);
  if (checked === null) throw proofError(PASSKEY_REFUSED);
  return { kind: 'passkey', checked };
}

async function verifyTyped(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  { account, proof }: { readonly account: LockedAccount; readonly proof: TypedProof },
): Promise<'password' | 'code' | null> {
  const { password, code, checked } = proof;
  // Before the password, so that the answer says nothing about it.
  if (hasCode(code) && appChanged(account, checked)) {
    throw new HttpError('conflict', 'The authenticator app has just changed. Try again.');
  }
  if (!(await verifyPassword(account.passwordHash, password))) return 'password';
  if (account.secondFactor === 'none') return null;
  if (account.app !== 'on' || checked === null) return 'code';
  const key = deps.keys.loginAttempt;
  const typed = { kind: 'totp', checked } as const;
  if (await useCode(trx, ctx, deps, { account, typed })) {
    await clearWrongCodes(trx, key, account.userId, ['totp']);
    return null;
  }
  await countWrongCode(trx, ctx, key, { account, kind: 'totp' });
  return 'code';
}

export async function verifyProof(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  {
    account,
    session,
    proof,
  }: { readonly account: LockedAccount; readonly session: SessionInfo; readonly proof: Proof },
): Promise<'password' | 'code' | 'passkey' | null> {
  if (proof.kind === 'typed') return await verifyTyped(trx, ctx, deps, { account, proof });
  const { checked } = proof;
  return (await provePasskey(trx, ctx, deps, { account, session, checked })) ? null : 'passkey';
}

export function wrongProof(account: LockedAccount): string {
  return account.secondFactor === 'none' ? WRONG_PASSWORD : WRONG_PASSWORD_OR_CODE;
}
