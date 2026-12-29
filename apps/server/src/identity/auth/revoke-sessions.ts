import type { TenantDb } from '@kronaut/db';
import { stopWrites } from '../../base/http/caller/write-lock.ts';
import type { SessionInfo } from '../../base/http/request.ts';

export async function revokeSession(
  db: TenantDb,
  { sessionId, userId }: Pick<SessionInfo, 'sessionId' | 'userId'>,
): Promise<void> {
  await stopWrites(db, userId);
  await db.deleteFrom('sessions').where('id', '=', sessionId).execute();
}

export async function revokeAllSessions(db: TenantDb, userId: string): Promise<number> {
  await stopWrites(db, userId);
  const result = await db.deleteFrom('sessions').where('user_id', '=', userId).executeTakeFirst();
  return Number(result.numDeletedRows);
}
