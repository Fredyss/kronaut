import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { lockOpen } from '../../../base/workspaces/open.ts';
import { lockFreeVideos, lockVideo } from '../../../records/original-availability/clearing.ts';
import {
  isClearing,
  lockSettings,
  recordVisit,
} from '../../../records/original-availability/clearing-settings.ts';
import { type StoredVideo, storedVideos } from '../../../records/original-availability/held.ts';
import { WAIT_AGAIN } from '../../../records/original-availability/wait.ts';
import { isPaused } from '../check/paused.ts';

const SYSTEM: Actor = { kind: 'system' };
const BATCH = 100;

// The first locks of every transaction of the task. Closing a workspace and a pause of the instance stop it.
export async function mayWork(trx: TenantDb, workspaceId: string): Promise<boolean> {
  return (await lockOpen(trx, workspaceId)) && !(await isPaused(trx));
}

// The same, and the setting lets videos of this workspace be cleared. A change of it comes before or after.
export async function mayClear(trx: TenantDb, workspaceId: string): Promise<boolean> {
  return (
    (await mayWork(trx, workspaceId)) && isClearing(await lockSettings(trx, workspaceId, 'share'))
  );
}

export type Visit = 'stop' | 'finish' | 'clear';

// 'finish' for a workspace where nothing new may be cleared, but what was begun still ends.
export async function beginVisit(db: Database, workspaceId: string): Promise<Visit> {
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await mayWork(trx, workspaceId))) return 'stop';
    const settings = await lockSettings(trx, workspaceId, 'change');
    if (settings === undefined) return 'finish';
    await recordVisit(trx, workspaceId);
    return isClearing(settings) ? 'clear' : 'finish';
  });
}

const starts = ({ held, waits, late }: StoredVideo) => held === null && (!waits || late);
const stops = ({ held, waits }: StoredVideo) => held !== null && waits;

function asking(workspaceId: string, videos: readonly StoredVideo[]) {
  const posts = [...new Set(videos.flatMap((video) => video.posts))];
  return { workspaceId, only: { ids: videos.map(({ id }) => id), posts } };
}

async function setClock(
  trx: TenantDb,
  { workspaceId, ids }: { readonly workspaceId: string; readonly ids: readonly string[] },
  since: 'now' | 'none',
): Promise<void> {
  if (ids.length === 0) return;
  await trx
    .updateTable('media_assets')
    .set(since === 'now' ? { free_since: sql<Date>`now()` } : WAIT_AGAIN)
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', ids)
    .execute();
}

// Starts the clock of every video that nothing needs any more, and empties that of one that something needs, in case a
// use was missed. Each batch asks again once it holds the rows, because a post may have taken a video meanwhile. A
// video that someone else holds right now has its turn in the next run.
async function setClocks(
  db: Database,
  workspaceId: string,
  videos: readonly StoredVideo[],
): Promise<boolean> {
  const wrong = videos.filter((video) => starts(video) || stops(video));
  for (let at = 0; at < wrong.length; at += BATCH) {
    const asked = asking(workspaceId, wrong.slice(at, at + BATCH));
    const goesOn = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      if (!(await mayClear(trx, workspaceId))) return false;
      const ids = await lockFreeVideos(trx, workspaceId, asked.only.ids);
      const now = await storedVideos(trx, { workspaceId, only: { ...asked.only, ids } });
      const idsOf = (some: typeof starts) => now.filter(some).map(({ id }) => id);
      await setClock(trx, { workspaceId, ids: idsOf(starts) }, 'now');
      await setClock(trx, { workspaceId, ids: idsOf(stops) }, 'none');
      return true;
    });
    if (!goesOn) return false;
  }
  return true;
}

// The videos to clear now, after every clock was looked at.
export async function dueVideos(db: Database, workspaceId: string): Promise<StoredVideo[]> {
  const videos = await db.withTenant(workspaceId, SYSTEM, (trx) =>
    storedVideos(trx, { workspaceId }),
  );
  if (!(await setClocks(db, workspaceId, videos))) return [];
  return videos.filter(({ due }) => due);
}

// Under the lock on its row, in a new statement: whoever took the video first has changed what this reads.
export async function stillDue(
  trx: TenantDb,
  workspaceId: string,
  video: StoredVideo,
): Promise<boolean> {
  await lockVideo(trx, { workspaceId, mediaId: video.id, key: video.key });
  const [now] = await storedVideos(trx, asking(workspaceId, [video]));
  return now?.due === true;
}
