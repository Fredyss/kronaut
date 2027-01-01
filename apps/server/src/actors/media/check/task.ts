import type { Actor, TenantDb } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import * as z from 'zod';
import { recordCronRun } from '../../../infrastructure/jobs/cron-run.ts';
import { CRON_LIMIT_MS, CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import {
  dropNextMediaCheck,
  enqueueDamagedCount,
  enqueueMediaCheck,
} from '../../../infrastructure/jobs/media-jobs.ts';
import type { Encrypting } from '../../../infrastructure/media-keys/media-folder.ts';
import { type LookDeps, lookAtFiles, PlaceSchema } from './look.ts';

const SYSTEM: Actor = { kind: 'system' };

const PayloadSchema = z.object({
  from: PlaceSchema.default('start'),
  failed: z.string().optional(),
});

export interface MediaCheckDeps extends LookDeps {
  readonly encrypting: Pick<Encrypting, 'tellMediaServer'>;
  readonly limitMs?: number;
}

// A media folder that was brought back by hand can hold an older state file or none, and nothing is served then.
async function tellMediaServer({ encrypting, logger }: MediaCheckDeps): Promise<void> {
  await encrypting.tellMediaServer().catch((err: unknown) => {
    logger.error({ err }, 'the state file of the media folder cannot be written');
  });
}

// Shares its queue with the other jobs that read all files. After an hour, or when the worker stops, it goes to the
// end of that queue and goes on from there. A start does all that the next part of an earlier look would do. A look
// that failed in one of its parts ends as failed, because only the last run shows on the system page.
export function mediaCheckTask(deps: MediaCheckDeps): Task {
  const system = <T>(work: (trx: TenantDb) => Promise<T>) => deps.db.withActor(SYSTEM, work);
  return async (payload, { abortSignal }) => {
    const { from, failed: given } = PayloadSchema.parse(payload ?? {});
    const limit = AbortSignal.timeout(deps.limitMs ?? CRON_LIMIT_MS[CRON_TASKS.mediaCheck]);
    const signal = abortSignal === undefined ? limit : AbortSignal.any([limit, abortSignal]);
    await recordCronRun(deps.db, CRON_TASKS.mediaCheck, async () => {
      if (from === 'start') await tellMediaServer(deps);
      const dropped = from === 'start' ? await system(dropNextMediaCheck) : undefined;
      const { next, failed, detail } = await lookAtFiles(deps, from, signal);
      const reason = failed ? detail : (given ?? dropped);
      await system(async (trx) => {
        if (next !== null) await enqueueMediaCheck(trx, { from: next, failed: reason });
        await enqueueDamagedCount(trx);
      });
      if (reason !== undefined) throw new Error(reason);
      return detail;
    });
  };
}
