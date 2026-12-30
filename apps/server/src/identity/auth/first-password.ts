import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { issueFirstPasswordToken, resetLink } from './one-time-tokens/reset-token.ts';
import { restoreMark } from './one-time-tokens/restore-mark.ts';

export interface FirstPasswordDeps {
  readonly resetKey: Uint8Array;
  readonly publicUrl: URL;
}

// Null once the account has a password: from then on only the command line may give it a link.
export async function firstPasswordLink(
  trx: TenantDb,
  { resetKey, publicUrl }: FirstPasswordDeps,
  { userId, now }: { readonly userId: string; readonly now: Temporal.Instant },
): Promise<string | null> {
  const user = await trx
    .selectFrom('users')
    .select('password_hash')
    .where('id', '=', userId)
    .where('erased_at', 'is', null)
    .executeTakeFirst();
  if (user === undefined || user.password_hash !== null) return null;
  const restored = await restoreMark(trx);
  return resetLink(publicUrl, issueFirstPasswordToken(resetKey, { userId, restored, now }));
}
