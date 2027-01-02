import type { Database, SweepRow, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { SYSTEM } from '../../../access/post-access/lock.ts';
import type { BrokerClient } from '../../../base/broker/client.ts';
import { isOpen } from '../../../base/workspaces/open.ts';
import {
  COVER_TRIES,
  type CoverKey,
  type CoverRow,
  endVideoCover,
  lockCover,
} from '../../../records/video-covers/covers.ts';
import type { VideoCoverEnd } from '../../../records/video-covers/ends.ts';
import { rightHolds } from './rights.ts';
import { tellCover } from './tell.ts';

export interface CoverDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

const LIMIT = 1000;
const PARALLEL = 4;
// A run stops asking before the next one starts.
const BUDGET_MS = 40_000;

type Look = 'due' | 'waits' | 'over';

function lockPostOf(trx: TenantDb, { workspaceId, destinationId }: CoverKey) {
  return trx
    .selectFrom('posts')
    .select(['id', 'deleted_at'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', (eb) =>
      eb
        .selectFrom('post_destinations')
        .select('post_id')
        .where('workspace_id', '=', workspaceId)
        .where('id', '=', destinationId),
    )
    .forNoKeyUpdate()
    .executeTakeFirst();
}

async function endOf(
  deps: CoverDeps,
  trx: TenantDb,
  key: CoverKey,
  cover: CoverRow,
): Promise<VideoCoverEnd | null> {
  // Left behind by a broker that died during the try.
  if (cover.ends_as !== null && !cover.under_way) return cover.ends_as;
  if (!(await isOpen(trx, key.workspaceId))) return 'workspace_closed';
  if (!(await rightHolds(trx, key, deps.now()))) return 'right_ended';
  if (cover.under_way) return null;
  if (cover.time_up) return 'time_up';
  return cover.tries >= COVER_TRIES ? 'tries_used' : null;
}

// Null once the cover has ended.
async function stillWaits(
  deps: CoverDeps,
  trx: TenantDb,
  key: CoverKey,
  { cover, deleted }: { readonly cover: CoverRow; readonly deleted: boolean },
): Promise<'due' | 'waits' | null> {
  const end = deleted ? 'post_deleted' : await endOf(deps, trx, key, cover);
  if (end !== null) {
    await endVideoCover(trx, key, cover, end);
    return null;
  }
  return cover.due && !cover.under_way ? 'due' : 'waits';
}

function look(deps: CoverDeps, key: CoverKey): Promise<Look> {
  return deps.db.withTenant(key.workspaceId, SYSTEM, async (trx) => {
    const post = await lockPostOf(trx, key);
    const cover = await lockCover(trx, key);
    if (post === undefined || cover === undefined) return 'over';
    const deleted = post.deleted_at !== null;
    if (cover.state === 'waiting') {
      const waits = await stillWaits(deps, trx, key, { cover, deleted });
      if (waits !== null) return waits;
    }
    await tellCover(trx, key, deleted ? null : post.id);
    return 'over';
  });
}

async function watchOne(deps: CoverDeps, { workspaceId, id }: SweepRow, open: () => boolean) {
  const key = { workspaceId, destinationId: id };
  const found = await look(deps, key);
  if (found !== 'due' || !open()) return found;
  // With or without an answer, the row says how it went.
  await deps.broker.call('publish.cover', key);
  await look(deps, key);
  return 'tried';
}

// Every minute, over all covers that wait or that nobody was told about yet. Not only the due ones: a right that ended
// ends the cover too (ADR-0129).
export async function watchCovers(deps: CoverDeps): Promise<string> {
  const rows = await deps.db.sweeps.openCovers(LIMIT);
  const counts = { due: 0, waits: 0, over: 0, tried: 0, failed: 0 };
  const deadline = deps.now().epochMilliseconds + BUDGET_MS;
  const open = () => deps.now().epochMilliseconds < deadline;
  let next = 0;
  const lane = async (): Promise<void> => {
    for (let row = rows[next++]; row !== undefined; row = rows[next++]) {
      try {
        counts[await watchOne(deps, row, open)]++;
      } catch (err) {
        counts.failed++;
        deps.logger.error({ err, destinationId: row.id }, 'a cover could not be looked at');
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, rows.length) }, lane));
  return JSON.stringify(counts);
}
