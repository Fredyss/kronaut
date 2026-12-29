import type { TenantDb } from '@kronaut/db';
import type { RequestContext } from '../../base/http/request.ts';
import { revokeAllSessions } from './revoke-sessions.ts';
import { newSessionToken, SESSION_COOKIE } from './session.ts';

export interface RenewedSession {
  readonly token: string;
  readonly expiresAt: Date;
}

// After a password or factor change only the browser that made it stays signed in: a copy of its old cookie is refused
// like every other session. The new session keeps the end and the rights of the old one.
export async function renewSession(
  trx: TenantDb,
  key: Uint8Array,
  { userId, sessionId }: { readonly userId: string; readonly sessionId: string },
): Promise<RenewedSession> {
  const kept = await trx
    .selectFrom('sessions')
    .select(['expires_at', 'idle_expires_at', 'reauthenticated_at', 'opened_with', 'enrol_until'])
    .where('id', '=', sessionId)
    .executeTakeFirstOrThrow();
  await revokeAllSessions(trx, userId);
  const { token, hash } = newSessionToken(key);
  await trx
    .insertInto('sessions')
    .values({ ...kept, user_id: userId, token_hash: hash })
    .execute();
  return { token, expiresAt: kept.expires_at };
}

export function setRenewedCookie(ctx: RequestContext, { token, expiresAt }: RenewedSession): void {
  const left = expiresAt.getTime() - ctx.now.epochMilliseconds;
  ctx.setCookie(SESSION_COOKIE, token, { maxAgeSeconds: Math.max(1, Math.floor(left / 1000)) });
}
