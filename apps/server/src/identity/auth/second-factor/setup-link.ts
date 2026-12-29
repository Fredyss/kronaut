import { createHash } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { constantTimeEqual, TOKEN_PREFIX } from '../../../base/crypto/crypto.ts';
import { rpIdOf } from '../../../infrastructure/passkeys/site.ts';
import { issueToken, type VerifiedToken, verifyToken } from '../one-time-tokens/signed-token.ts';
import { accountBinding, type LockedAccount, lockAccount } from './account.ts';

const LINK = { prefix: TOKEN_PREFIX.setupLink, ttlSeconds: 15 * 60 } as const;
const PAGE = '/setup-link';
const LINK_ID_HEX = 32;

export const LINK_OPENED = 'user.setup_link_opened';

export async function setupLink(
  trx: TenantDb,
  key: Uint8Array,
  issue: {
    readonly account: LockedAccount;
    readonly now: Temporal.Instant;
    readonly publicUrl: string | URL;
  },
): Promise<string> {
  const { account, now, publicUrl } = issue;
  const binding = await accountBinding(trx, account);
  const url = new URL(PAGE, publicUrl);
  url.hash = `token=${issueToken(LINK, key, { userId: account.userId, binding, now })}`;
  return url.href;
}

export type PrintedLink =
  | { readonly kind: 'link'; readonly link: string }
  | { readonly kind: 'no_account' | 'no_password' | 'has_factor' };

export async function printSetupLink(
  trx: TenantDb,
  key: Uint8Array,
  issue: { readonly userId: string; readonly now: Temporal.Instant; readonly publicUrl: URL },
): Promise<PrintedLink> {
  const { userId, now, publicUrl } = issue;
  const account = await lockAccount(trx, userId, rpIdOf(publicUrl));
  if (account === null) return { kind: 'no_account' };
  if (account.passwordHash === null) return { kind: 'no_password' };
  if (account.secondFactor !== 'none') return { kind: 'has_factor' };
  await trx
    .insertInto('security_events')
    .values({ kind: 'cli.setup_link_issued', user_id: userId, detail: '{}' })
    .execute();
  return { kind: 'link', link: await setupLink(trx, key, { account, now, publicUrl }) };
}

export function verifySetupLink(
  key: Uint8Array,
  token: string,
  now: Temporal.Instant,
): VerifiedToken | null {
  return verifyToken(LINK, key, token, now);
}

export function setupLinkId(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex').slice(0, LINK_ID_HEX);
}

export async function setupLinkUsable(
  trx: TenantDb,
  account: LockedAccount,
  link: { readonly id: string; readonly binding: Buffer },
): Promise<boolean> {
  if (account.secondFactor !== 'none') return false;
  if (!constantTimeEqual(await accountBinding(trx, account), link.binding)) return false;
  const opened = await trx
    .selectFrom('security_events')
    .select('id')
    .where('user_id', '=', account.userId)
    .where('kind', '=', LINK_OPENED)
    .where(sql<string>`detail->>'link'`, '=', link.id)
    .limit(1)
    .executeTakeFirst();
  return opened === undefined;
}
