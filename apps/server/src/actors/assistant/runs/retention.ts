import { toDate } from '@kronaut/core';
import type { Actor, Database } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { sweepCron } from '../../../infrastructure/jobs/workspace-sweep.ts';
import { REPLAY_MINUTES_MAX } from './runs.ts';

const KEPT_HOURS = 24;
const SYSTEM: Actor = { kind: 'system' };

export interface AssistantRetentionDeps {
  readonly db: Database;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

export async function purgeAssistantRuns({
  db,
  logger,
  now,
}: AssistantRetentionDeps): Promise<string> {
  const counts = { workspaces: 0, answers: 0, runs: 0, failed: 0 };
  const answersBefore = toDate(now().subtract({ minutes: REPLAY_MINUTES_MAX }));
  const runsBefore = toDate(now().subtract({ hours: KEPT_HOURS }));
  return await sweepCron(
    { db, logger },
    CRON_TASKS.assistantRetention,
    counts,
    async (workspaceId) => {
      await db.withTenant(workspaceId, SYSTEM, async (trx) => {
        const deleted = await trx
          .deleteFrom('assistant_runs')
          .where('workspace_id', '=', workspaceId)
          .where('created_at', '<=', runsBefore)
          .executeTakeFirst();
        const emptied = await trx
          .updateTable('assistant_runs')
          .set({ answer: null })
          .where('workspace_id', '=', workspaceId)
          .where('answer', 'is not', null)
          .where('ended_at', '<=', answersBefore)
          .executeTakeFirst();
        counts.workspaces += 1;
        counts.runs += Number(deleted.numDeletedRows);
        counts.answers += Number(emptied.numUpdatedRows);
      });
    },
  );
}
