import type { Actor, Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';

const SYSTEM: Actor = { kind: 'system' };

export async function fence(db: Database, instanceId: string, logger: Logger): Promise<void> {
  const paused = await db.withActor(SYSTEM, async (trx) => {
    const result = await sql<{
      paused: boolean;
    }>`select instance_fence(${instanceId}::uuid) as paused`.execute(trx);
    return result.rows[0]?.paused === true;
  });
  if (paused) logger.warn({ instanceId }, 'publishing is paused');
}
