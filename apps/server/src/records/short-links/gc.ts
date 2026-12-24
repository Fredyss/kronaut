import type { Actor, Database } from '@kronaut/db';
import { sql } from 'kysely';
import { type SweepDeps, visitWorkspaces } from '../../infrastructure/jobs/workspace-sweep.ts';

const SHORT_LINK_RETENTION_DAYS = 90;
const FINAL_STATES = ['published', 'failed', 'canceled'] as const;
const DELETE_BATCH = 10_000;
const SYSTEM: Actor = { kind: 'system' };

async function purgeWorkspace(db: Database, workspaceId: string, batch: number): Promise<number> {
  let total = 0;
  for (;;) {
    const deleted = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const result = await trx
        .deleteFrom('short_links')
        .where('workspace_id', '=', workspaceId)
        .where('destination_id', 'in', (eb) =>
          eb
            .selectFrom('post_destinations')
            .select('id')
            .where('workspace_id', '=', workspaceId)
            .where('state', 'in', FINAL_STATES)
            .where(
              'updated_at',
              '<',
              sql<Date>`now() - make_interval(days => ${SHORT_LINK_RETENTION_DAYS})`,
            )
            .where((inner) =>
              inner.exists(
                inner
                  .selectFrom('short_links as s')
                  .select('s.destination_id')
                  .whereRef('s.workspace_id', '=', 'post_destinations.workspace_id')
                  .whereRef('s.destination_id', '=', 'post_destinations.id'),
              ),
            )
            .orderBy('id')
            .limit(batch),
        )
        .executeTakeFirst();
      return Number(result.numDeletedRows);
    });
    total += deleted;
    if (deleted === 0) return total;
  }
}

export async function purgeShortLinks(
  deps: SweepDeps,
  batch: number = DELETE_BATCH,
): Promise<number> {
  let total = 0;
  const walk = { task: 'short_link_retention', closed: 'visit' } as const;
  const failed = await visitWorkspaces(deps, walk, async (workspaceId) => {
    total += await purgeWorkspace(deps.db, workspaceId, batch);
  });
  if (failed > 0) throw new Error(JSON.stringify({ shortLinks: total, failed }));
  return total;
}
