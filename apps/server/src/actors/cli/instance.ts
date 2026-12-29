import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { CommandError } from './errors.ts';

export interface InstanceCommandDeps {
  readonly db: Database;
  readonly logger: Logger;
}

// An older schema lacks one of these: it marks a restore without ending or pausing every access, or releases the
// instance without holding back what the backup can't vouch for.
const PAUSES_ACCESS = 'public.restore_pause_access()';
const PAUSES_WEBHOOKS = 'public.restore_pause_webhooks()';
const HOLDS_POSTS = 'public.restore_hold_posts()';
const HOLDS_FEEDS = 'public.restore_hold_feeds()';
const MARKS_COPIES = 'public.instance_mark_copy(uuid)';

async function knows(db: Database, ...steps: readonly string[]): Promise<boolean> {
  return await db.withActor({ kind: 'cli' }, async (trx) => {
    const result = await sql<{ found: boolean }>`
      select bool_and(to_regprocedure(step) is not null) as found from unnest(${steps}::text[]) step
    `.execute(trx);
    return result.rows[0]?.found === true;
  });
}

export async function restoreComplete(deps: InstanceCommandDeps): Promise<number> {
  const epoch = await deps.db.withActor({ kind: 'cli' }, async (trx) => {
    const result = await sql<{ epoch: number }>`select instance_mark_restored() as epoch`.execute(
      trx,
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('instance_mark_restored returned nothing');
    return row.epoch;
  });
  deps.logger.info({ epoch }, 'restore marked complete; publishing paused');
  if (!(await knows(deps.db, PAUSES_ACCESS, PAUSES_WEBHOOKS))) {
    throw new CommandError((m) => m.restore_needs_migrate({}));
  }
  return epoch;
}

export async function release(deps: InstanceCommandDeps, instanceId: string): Promise<void> {
  if (
    !(await knows(deps.db, PAUSES_ACCESS, PAUSES_WEBHOOKS, HOLDS_POSTS, HOLDS_FEEDS, MARKS_COPIES))
  ) {
    throw new CommandError((m) => m.release_needs_migrate({}));
  }
  const released = await deps.db.withActor({ kind: 'cli' }, async (trx) => {
    const tzdb = process.versions.tz ?? null;
    const result = await sql<{ released: boolean }>`
      select instance_release(${instanceId}::uuid, ${tzdb}) as released
    `.execute(trx);
    return result.rows[0]?.released === true;
  });
  if (!released) {
    throw new CommandError(
      (m) => `${m.release_marked_copy({})}\n${m.restore_check_people({})}\n${m.release_again({})}`,
    );
  }
  deps.logger.info({ instanceId }, 'instance released');
}
