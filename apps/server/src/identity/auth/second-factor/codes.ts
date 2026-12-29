import { toDate } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import type { TenantDb } from '@kronaut/db';
import type { HttpDeps } from '../../../base/http/pipeline/kernel.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { openTotpSeed } from '../../../infrastructure/credentials/totp-seed.ts';
import type { CodeKind, LockedAccount } from './account.ts';
import { readRecoveryCode, recoveryCodeHash } from './recovery-code.ts';
import { matchingStep } from './totp.ts';

export const CODE_MAX_LENGTH = 64;

export interface CodeDeps extends Pick<HttpDeps, 'keys'> {
  readonly keyring: Keyring;
}

export interface TypedCode {
  readonly kind: CodeKind;
  readonly code: string;
}

async function useTotp(
  trx: TenantDb,
  ctx: RequestContext,
  { keyring }: CodeDeps,
  { account, code }: { readonly account: LockedAccount; readonly code: string },
): Promise<boolean> {
  if (account.seed === null) return false;
  const seed = openTotpSeed(keyring, account.userId, account.seed);
  const step = matchingStep(seed, { code, now: ctx.now, lastStep: account.lastStep });
  seed.fill(0);
  if (step === null) return false;
  await trx
    .updateTable('users')
    .set({ totp_last_step: String(step) })
    .where('id', '=', account.userId)
    .execute();
  return true;
}

async function useRecoveryCode(
  trx: TenantDb,
  ctx: RequestContext,
  { keys }: CodeDeps,
  { account, code }: { readonly account: LockedAccount; readonly code: string },
): Promise<boolean> {
  const read = readRecoveryCode(code);
  if (read === null) return false;
  const used = await trx
    .updateTable('user_recovery_codes')
    .set({ used_at: toDate(ctx.now) })
    .where('user_id', '=', account.userId)
    .where('code_hash', '=', recoveryCodeHash(keys.recoveryCode, account.userId, read))
    .where('used_at', 'is', null)
    .executeTakeFirst();
  return used.numUpdatedRows === 1n;
}

export function useCode(
  trx: TenantDb,
  ctx: RequestContext,
  deps: CodeDeps,
  { account, typed }: { readonly account: LockedAccount; readonly typed: TypedCode },
): Promise<boolean> {
  const use = typed.kind === 'totp' ? useTotp : useRecoveryCode;
  return use(trx, ctx, deps, { account, code: typed.code });
}

export async function usableKinds(
  trx: TenantDb,
  account: LockedAccount,
): Promise<('passkey' | CodeKind)[]> {
  const kinds: ('passkey' | CodeKind)[] = [
    ...(account.passkeys.counting > 0 ? (['passkey'] as const) : []),
    ...(account.app === 'on' ? (['totp'] as const) : []),
  ];
  if (account.counts.recovery_code.off) return kinds;
  const left = await trx
    .selectFrom('user_recovery_codes')
    .select('id')
    .where('user_id', '=', account.userId)
    .where('used_at', 'is', null)
    .limit(1)
    .executeTakeFirst();
  return left === undefined ? kinds : [...kinds, 'recovery_code'];
}
