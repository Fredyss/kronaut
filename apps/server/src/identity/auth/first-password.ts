import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { ServerConfig } from '../../base/config/config.ts';
import { purposeKey } from '../../base/crypto/crypto.ts';
import { isInstanceAdmin } from './instance-admins.ts';
import { issueFirstPasswordToken, resetLink } from './one-time-tokens/reset-token.ts';
import { restoreMark } from './one-time-tokens/restore-mark.ts';

export interface FirstPasswordDeps {
  readonly resetKey: Uint8Array;
  readonly publicUrl: URL;
  readonly instanceAdmins: readonly string[];
}

export function firstPasswordDeps({
  secret,
  publicUrl,
  instanceAdmins,
}: Pick<ServerConfig, 'secret' | 'publicUrl' | 'instanceAdmins'>): FirstPasswordDeps {
  return { resetKey: purposeKey(secret, 'reset-token/v1'), publicUrl, instanceAdmins };
}

// Null for an instance admin, whose account already opens the server's own pages, and for anyone who has a password:
// only the command line gives them a link.
export async function firstPasswordLink(
  trx: TenantDb,
  { resetKey, publicUrl, instanceAdmins }: FirstPasswordDeps,
  { userId, now }: { readonly userId: string; readonly now: Temporal.Instant },
): Promise<string | null> {
  const user = await trx
    .selectFrom('users')
    .select(['email', 'password_hash'])
    .where('id', '=', userId)
    .where('erased_at', 'is', null)
    .executeTakeFirst();
  if (user === undefined || user.password_hash !== null) return null;
  if (isInstanceAdmin(instanceAdmins, user.email)) return null;
  const restored = await restoreMark(trx);
  return resetLink(publicUrl, issueFirstPasswordToken(resetKey, { userId, restored, now }));
}
