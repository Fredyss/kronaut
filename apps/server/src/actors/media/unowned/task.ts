import { toDate } from '@kronaut/core';
import type { Actor } from '@kronaut/db';
import type { Staging } from '@kronaut/media';
import type { Task } from 'graphile-worker';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { recordCronRun } from '../../../infrastructure/jobs/cron-run.ts';
import { CRON_LIMIT_MS, CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import {
  enqueueUnownedFiles,
  type UnownedFilesRun,
} from '../../../infrastructure/jobs/media-jobs.ts';
import { removeIfUnowned, unownedKeys } from '../../../records/original-availability/key-lock.ts';
import { type FolderDeps, isOwnFolder } from '../check/folder.ts';

const SYSTEM: Actor = { kind: 'system' };
const PAGE = 1000;
const MIN_AGE_HOURS = 7 * 24;

type Place = UnownedFilesRun['from'];

const PayloadSchema = z.object({
  from: z
    .object({ shelf: z.enum(['stored', 'staged']), key: z.string() })
    .default({ shelf: 'stored', key: '' }),
}) satisfies z.ZodType<UnownedFilesRun>;

export interface UnownedFilesDeps extends FolderDeps {
  readonly staging: Pick<Staging, 'list' | 'arrivedAt' | 'remove'>;
  readonly now: () => Temporal.Instant;
  readonly limitMs?: number;
}

function shelfOf({ store, staging }: UnownedFilesDeps, name: Place['shelf']) {
  return name === 'stored' ? { ...store, remove: store.delete } : staging;
}

async function clearShelf(
  deps: UnownedFilesDeps,
  { shelf: name, key: after }: Place,
  signal: AbortSignal,
): Promise<{ readonly next: Place | null; readonly removed: number }> {
  const { db, logger } = deps;
  const shelf = shelfOf(deps, name);
  const before = toDate(deps.now().subtract({ hours: MIN_AGE_HOURS }));
  const keys = (await shelf.list()).filter((key) => key > after);
  let removed = 0;
  for (let start = 0; start < keys.length; start += PAGE) {
    if (signal.aborted) return { next: { shelf: name, key: keys[start - 1] ?? after }, removed };
    const page = keys.slice(start, start + PAGE);
    for (const key of await db.withActor(SYSTEM, (trx) => unownedKeys(trx, page))) {
      const arrived = await shelf.arrivedAt(key);
      if (arrived === null || arrived >= before) continue;
      if (!(await removeIfUnowned(db, key, shelf.remove))) continue;
      logger.info({ key, shelf: name }, 'a file that belongs to nobody was removed');
      removed++;
    }
  }
  return { next: null, removed };
}

// Nothing goes from a folder in which no file is known: it may be the one of another server.
async function clearShelves(deps: UnownedFilesDeps, from: Place, signal: AbortSignal) {
  const own = await isOwnFolder(deps, { task: CRON_TASKS.unownedFiles, signal }).catch((err) => {
    if (signal.aborted) return null;
    throw err;
  });
  if (own === null) return { next: from, removed: 0 };
  if (!own) return { next: null, removed: 0 };
  const first = await clearShelf(deps, from, signal);
  if (first.next !== null || from.shelf === 'staged') return first;
  const { next, removed } = await clearShelf(deps, { shelf: 'staged', key: '' }, signal);
  return { next, removed: first.removed + removed };
}

// Files whose rows are gone or never came, because the server stopped at that moment. It shares its queue with the
// other jobs that go through all files, and goes on at the end of that queue after an hour (PRD-020).
export function unownedFilesTask(deps: UnownedFilesDeps): Task {
  return async (payload, { abortSignal }) => {
    const { from } = PayloadSchema.parse(payload ?? {});
    const limit = AbortSignal.timeout(deps.limitMs ?? CRON_LIMIT_MS[CRON_TASKS.unownedFiles]);
    const signal = abortSignal === undefined ? limit : AbortSignal.any([limit, abortSignal]);
    await recordCronRun(deps.db, CRON_TASKS.unownedFiles, async () => {
      const { next, removed } = await clearShelves(deps, from, signal);
      if (next !== null) {
        await deps.db.withActor(SYSTEM, (trx) => enqueueUnownedFiles(trx, { from: next }));
      }
      return JSON.stringify({ removed });
    });
  };
}
