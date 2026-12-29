import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';

const SYSTEM: Actor = { kind: 'system' };
const COPY_MARKED =
  'this database belonged to another instance id, so it counts as restored: every session and review link has ended, and API keys, agents, standing approvals and webhooks are paused until an owner or admin confirms each one in the app. Send clients new links, and ask people to check their second factor and to change any password that leaked after the copy was made. Then run `kronaut release`';

async function epoch(trx: TenantDb): Promise<number | undefined> {
  const state = await trx.selectFrom('instance_state').select('restore_epoch').executeTakeFirst();
  return state?.restore_epoch;
}

export async function fence(db: Database, instanceId: string, logger: Logger): Promise<void> {
  const { paused, marked } = await db.withActor(SYSTEM, async (trx) => {
    const before = await epoch(trx);
    const result = await sql<{
      paused: boolean;
    }>`select instance_fence(${instanceId}::uuid) as paused`.execute(trx);
    return {
      paused: result.rows[0]?.paused === true,
      marked: before !== undefined && (await epoch(trx)) !== before,
    };
  });
  if (marked) logger.warn({ instanceId }, COPY_MARKED);
  if (paused) logger.warn({ instanceId }, 'publishing is paused');
}
