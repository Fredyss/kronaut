import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { sweepCron } from '../../../infrastructure/jobs/workspace-sweep.ts';
import { removeIfUnreferenced } from '../../../records/original-availability/key-lock.ts';

const SYSTEM: Actor = { kind: 'system' };

export const UNUSED = sql<boolean>`NOT EXISTS (
  SELECT 1 FROM brand_styles s
   WHERE s.workspace_id = l.workspace_id AND s.brand_id = l.brand_id
     AND l.id IN (s.logo_on_light_id, s.logo_on_dark_id))`;

// Saving a style locks the brand too, so a logo can't come into use while this drops it.
async function dropOldUnused(trx: TenantDb, workspaceId: string): Promise<string[]> {
  const old = sql`l.workspace_id = ${workspaceId} AND l.created_at < now() - interval '1 day' AND ${UNUSED}
    AND NOT instance_paused() AND NOT EXISTS (
      SELECT 1 FROM brand_styles r
       WHERE r.workspace_id = l.workspace_id AND r.brand_id = l.brand_id
         AND r.updated_at >= now() - interval '1 day')`;
  await sql`
    SELECT b.id FROM brands b
     WHERE b.workspace_id = ${workspaceId}
       AND b.id IN (SELECT l.brand_id FROM brand_logos l WHERE ${old})
     ORDER BY b.id FOR UPDATE`.execute(trx);
  const { rows } = await sql<{ storage_key: string }>`
    DELETE FROM brand_logos l WHERE ${old} RETURNING l.storage_key`.execute(trx);
  return rows.map((row) => row.storage_key);
}

export interface UnusedLogoDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly logger: Logger;
}

export async function removeUnusedLogos({ db, store, logger }: UnusedLogoDeps): Promise<string> {
  const counts = { logos: 0, orphaned: 0, failed: 0 };
  const walk = { task: 'unused_logos', closed: 'skip' } as const;
  return await sweepCron({ db, logger }, walk, counts, async (workspaceId) => {
    const keys = await db.withTenant(workspaceId, SYSTEM, (trx) => dropOldUnused(trx, workspaceId));
    counts.logos += keys.length;
    for (const key of keys) {
      await removeIfUnreferenced(db, store, workspaceId, key).catch((err: unknown) => {
        logger.error({ err, workspaceId, key }, 'the file of an unused logo could not be removed');
        counts.orphaned += 1;
      });
    }
  });
}
