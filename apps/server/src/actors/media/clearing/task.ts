import type { Actor } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import { CRON_LIMIT_MS, CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { begunClearings, type VideoFile } from '../../../records/original-availability/clearing.ts';
import type { StoredFilesDeps } from '../../../records/original-availability/stored-files.ts';
import { folderInPlace, MediaFolderWrong, visitStored } from '../check/folder.ts';
import { beginOne, endOne } from './clear.ts';
import { beginVisit, dueVideos } from './visit.ts';

export interface ClearingDeps extends StoredFilesDeps {
  readonly limitMs?: number;
}

interface Run {
  readonly deps: StoredFilesDeps;
  readonly signal: AbortSignal;
  // After a while no other video is begun, so a slot of the worker is free for a post that is due. The next run goes on.
  readonly over: AbortSignal;
  readonly counts: Record<'cleared' | 'undone' | 'left' | 'failed', number>;
  // Looks once whether the media folder is there at all, and only when a file is about to go.
  readonly store: () => Promise<MediaStore>;
}

type Goes = 'on' | 'stop';

// A video that fails doesn't keep the others from their turn, and the next run tries it again.
async function attempt(run: Run, video: VideoFile, work: () => Promise<Goes>): Promise<Goes> {
  if (run.signal.aborted || run.over.aborted) return 'stop';
  try {
    return await work();
  } catch (err) {
    if (err instanceof MediaFolderWrong) throw err;
    if (run.signal.aborted && err === run.signal.reason) return 'stop';
    run.deps.logger.error({ err, ...video }, 'a video could not be cleared');
    run.counts.failed += 1;
    return 'on';
  }
}

async function end(run: Run, video: VideoFile): Promise<Goes> {
  const ended = await endOne({ ...run.deps, store: await run.store() }, video);
  if (ended === 'stop') return 'stop';
  if (ended === 'removed' || ended === 'gone') run.counts.cleared += 1;
  else run.counts[ended] += 1;
  return 'on';
}

async function endAllBegun(run: Run, workspaceId: string): Promise<Goes> {
  const begun = await run.deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    begunClearings(trx, workspaceId),
  );
  for (const video of begun) {
    if ((await attempt(run, video, () => end(run, video))) === 'stop') return 'stop';
  }
  return 'on';
}

async function clearDue(run: Run, workspaceId: string): Promise<void> {
  for (const due of await dueVideos(run.deps.db, workspaceId)) {
    const video = { workspaceId, mediaId: due.id, key: due.key };
    const goes = await attempt(run, video, async () => {
      const begun = await beginOne({ ...run.deps, store: await run.store() }, workspaceId, due);
      if (begun === 'begun') return await end(run, video);
      if (begun === 'left') run.counts.left += 1;
      return begun === 'stop' ? 'stop' : 'on';
    });
    if (goes === 'stop') return;
  }
}

const SYSTEM: Actor = { kind: 'system' };

// Deletes the originals of the videos that nothing needs any more, some days after they went out (ADR-0123).
export async function clearVideos(deps: ClearingDeps, signal: AbortSignal): Promise<string> {
  const task = CRON_TASKS.mediaClearing;
  let store: Promise<MediaStore> | undefined;
  const run: Run = {
    deps,
    signal,
    over: AbortSignal.timeout(deps.limitMs ?? CRON_LIMIT_MS[CRON_TASKS.mediaClearing]),
    counts: { cleared: 0, undone: 0, left: 0, failed: 0 },
    store: () => {
      store ??= folderInPlace(deps, { task, signal });
      return store;
    },
  };
  const failed = await visitStored(deps, { task, closed: 'skip' }, async (workspaceId) => {
    if (signal.aborted) return 'stop';
    const visit = await beginVisit(deps.db, workspaceId);
    if (visit === 'stop') return undefined;
    const goes = await endAllBegun(run, workspaceId);
    if (goes === 'on' && visit === 'clear') await clearDue(run, workspaceId);
    return undefined;
  });
  run.counts.failed += failed;
  const detail = JSON.stringify(run.counts);
  if (run.counts.failed > 0) throw new Error(detail);
  return detail;
}
