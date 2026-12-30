import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { createWaitingLines } from '../../base/http/waiting-lines.ts';
import { verifyPassword } from './password.ts';
import type { AuthDeps } from './routes.ts';
import type { LockedAccount } from './second-factor/account.ts';
import { clearWrongCodes, countWrongCode } from './second-factor/attempts.ts';
import { CODE_MAX_LENGTH, useCode } from './second-factor/codes.ts';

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

export const SessionCode = z.string().max(CODE_MAX_LENGTH).optional();

export interface Proof {
  readonly password: string;
  readonly code: string | undefined;
}

export async function verifyProof(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  { account, proof }: { readonly account: LockedAccount; readonly proof: Proof },
): Promise<'password' | 'code' | null> {
  if (!(await verifyPassword(account.passwordHash, proof.password))) return 'password';
  if (account.secondFactor === 'none') return null;
  if (account.app !== 'on' || proof.code === undefined || proof.code === '') return 'code';
  const key = deps.keys.loginAttempt;
  const typed = { kind: 'totp', code: proof.code } as const;
  if (await useCode(trx, ctx, deps, { account, typed })) {
    await clearWrongCodes(trx, key, account.userId, ['totp']);
    return null;
  }
  await countWrongCode(trx, ctx, key, { account, kind: 'totp' });
  return 'code';
}

export function wrongProof(account: LockedAccount): string {
  return account.secondFactor === 'none' ? WRONG_PASSWORD : WRONG_PASSWORD_OR_CODE;
}
