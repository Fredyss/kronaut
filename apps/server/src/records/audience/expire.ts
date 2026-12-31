import { audienceKeepHours, toDate } from '@kronaut/core';
import type { Actor } from '@kronaut/db';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type JobDeps, sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { empty } from './empty.ts';

// The task runs every hour, so it starts early enough for the limit to be the latest time.
const HEAD_START_HOURS = 2;
const SYSTEM: Actor = { kind: 'system' };

export async function emptyUnseen(deps: JobDeps, workspaceId: string): Promise<number> {
  const now = deps.now();
  let emptied = 0;
  for (const { manifest } of deps.providers.list()) {
    const { audience, id: provider } = manifest;
    if (audience === undefined) continue;
    const hours = Math.max(audienceKeepHours(audience) - HEAD_START_HOURS, 0);
    const before = toDate(now.subtract({ hours }));
    emptied += await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      empty(trx, workspaceId, { by: 'last_seen', provider, before }, 'not_seen'),
    );
  }
  return emptied;
}

// Goes on while publishing is paused and in a closed workspace: it is a promise to people outside Kronaut.
export async function emptyAudience(deps: JobDeps): Promise<string> {
  const counts = { emptied: 0, failed: 0 };
  const walk = { task: CRON_TASKS.audienceEmpty, closed: 'visit' } as const;
  return await sweepCron(deps, walk, counts, async (workspaceId) => {
    counts.emptied += await emptyUnseen(deps, workspaceId);
  });
}
