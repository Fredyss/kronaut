import { randomBytes } from 'node:crypto';
import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { RequestContext } from '../../../base/http/request.ts';
import { sealTotpSeed } from '../../../infrastructure/credentials/totp-seed.ts';
import { clearWrongCodes } from './attempts.ts';
import { base32, CROCKFORD } from './base32.ts';
import type { CodeDeps } from './codes.ts';
import { recoveryCodeHash } from './recovery-code.ts';

const RECOVERY_CODES = 10;
const RECOVERY_BYTES = 10;

function grouped(code: string): string {
  return code.replaceAll(/.{4}(?=.)/g, '$&-');
}

export async function replaceRecoveryCodes(
  trx: TenantDb,
  { keys }: CodeDeps,
  userId: string,
): Promise<string[]> {
  const codes = Array.from({ length: RECOVERY_CODES }, () =>
    base32(randomBytes(RECOVERY_BYTES), CROCKFORD),
  );
  await trx.deleteFrom('user_recovery_codes').where('user_id', '=', userId).execute();
  await trx
    .insertInto('user_recovery_codes')
    .values(
      codes.map((code) => ({
        user_id: userId,
        code_hash: recoveryCodeHash(keys.recoveryCode, userId, code),
      })),
    )
    .execute();
  await clearWrongCodes(trx, keys.loginAttempt, userId, ['recovery_code']);
  return codes.map(grouped);
}

export async function storeApp(
  trx: TenantDb,
  deps: CodeDeps,
  { userId, seed, step }: { readonly userId: string; readonly seed: Buffer; readonly step: number },
): Promise<void> {
  const sealed = sealTotpSeed(deps.keyring, userId, seed);
  await trx
    .updateTable('users')
    .set({
      totp_secret_ciphertext: sealed.ciphertext,
      totp_nonce: sealed.nonce,
      totp_wrapped_dek: sealed.wrappedDek,
      totp_kek_version: sealed.kekVersion,
      totp_last_step: String(step),
    })
    .where('id', '=', userId)
    .execute();
  await clearWrongCodes(trx, deps.keys.loginAttempt, userId, ['totp']);
}

export async function deleteApp(trx: TenantDb, { keys }: CodeDeps, userId: string): Promise<void> {
  await trx
    .updateTable('users')
    .set({
      totp_secret_ciphertext: null,
      totp_nonce: null,
      totp_wrapped_dek: null,
      totp_kek_version: null,
      totp_last_step: null,
    })
    .where('id', '=', userId)
    .execute();
  await clearWrongCodes(trx, keys.loginAttempt, userId, ['totp']);
}

export async function deleteRecoveryCodes(
  trx: TenantDb,
  { keys }: CodeDeps,
  userId: string,
): Promise<void> {
  await trx.deleteFrom('user_recovery_codes').where('user_id', '=', userId).execute();
  await clearWrongCodes(trx, keys.loginAttempt, userId, ['recovery_code']);
}

export async function endSetupRight(
  trx: TenantDb,
  ctx: RequestContext,
  sessionId: string,
  { proven }: { readonly proven: 'totp' | 'passkey' | null },
): Promise<void> {
  await trx
    .updateTable('sessions')
    .set({
      enrol_until: null,
      ...(proven === null ? {} : { opened_with: proven, reauthenticated_at: toDate(ctx.now) }),
    })
    .where('id', '=', sessionId)
    .execute();
}
