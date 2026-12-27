import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { CommandError } from './errors.ts';

export interface InstanceCommandDeps {
  readonly db: Database;
  readonly logger: Logger;
}

// A database restored to before restore_pause_access existed marks the restore without ending or pausing every access.
async function endsAccess(db: Database): Promise<boolean> {
  return await db.withActor({ kind: 'cli' }, async (trx) => {
    const result = await sql<{ found: boolean }>`
      select to_regprocedure('public.restore_pause_access()') is not null as found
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
  if (!(await endsAccess(deps.db))) {
    throw new CommandError((m) => m.restore_needs_migrate({}));
  }
  return epoch;
}

export async function release(deps: InstanceCommandDeps, instanceId: string): Promise<void> {
  if (!(await endsAccess(deps.db))) {
    throw new CommandError((m) => m.release_needs_migrate({}));
  }
  await deps.db.withActor({ kind: 'cli' }, (trx) =>
    sql`select instance_release(${instanceId}::uuid)`.execute(trx),
  );
  deps.logger.info({ instanceId }, 'instance released');
}
