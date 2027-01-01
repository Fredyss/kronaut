import { sql } from 'kysely';
import { pino } from 'pino';
import { expect } from 'vitest';
import { call, db, fake, ownerAuth, store } from '../../../../flow/posts/testing.ts';
import { type ClearingDeps, clearVideos } from '../task.ts';
import { moveTimes, query, type Video } from '../testing.ts';

export type Tally = Readonly<Record<'cleared' | 'undone' | 'left' | 'failed', number>>;

export const tally = (some: Partial<Tally> = {}): Tally => ({
  ...{ cleared: 0, undone: 0, left: 0, failed: 0 },
  ...some,
});

// A request of the owner that has to work.
export async function request(
  method: Parameters<typeof call>[0],
  path: string,
  body?: unknown,
): Promise<Response> {
  const response = await call(method, path, ownerAuth, body);
  expect(response.ok ? 'ok' : `${path}: ${await response.clone().text()}`).toBe('ok');
  return response;
}

// Before each test: no video and no setting is left from the one before, and clearing is on for one day.
export async function startAnew(): Promise<void> {
  fake.fallback({ kind: 'publish', url: 'https://fake.example.test/live' });
  fake.configureChain({});
  await moveTimes(
    sql`update media_assets set deleted_at = now(), original_removed_at = original_purged_at
         where kind = 'video'`,
    sql`delete from workspace_media_settings`,
  );
  await turnOn(1);
}

export async function turnOn(days: number | null): Promise<void> {
  await request('PATCH', 'media-clearing', { clearAfterDays: days });
}

// The time that is over by now, while the task came every hour.
export async function pass(hours: number): Promise<void> {
  const back = sql`make_interval(secs => ${Math.round(hours * 3600)})`;
  await moveTimes(
    sql`update media_assets set free_since = free_since - ${back}`,
    sql`update post_destinations set published_at = published_at - ${back}`,
    sql`update workspace_media_settings set changed_at = changed_at - ${back}`,
  );
}

// The same without a visit of the task.
export async function away(hours: number): Promise<void> {
  await pass(hours);
  const back = sql`make_interval(secs => ${Math.round(hours * 3600)})`;
  await query(sql`update workspace_media_settings set visited_at = visited_at - ${back}`);
}

export async function run(
  deps: Partial<ClearingDeps> = {},
  signal: AbortSignal = new AbortController().signal,
): Promise<Tally> {
  const logger = pino({ level: 'silent' });
  return JSON.parse(await clearVideos({ db, store, logger, ...deps }, signal)) as Tally;
}

// Starts the clocks, lets a day go by and runs again.
export async function runAfterADay(): Promise<Tally> {
  await run();
  await pass(24.1);
  return await run();
}

export type Now = 'stored' | 'waits' | 'begun' | 'cleared' | 'cleared, file left' | 'file lost';

// What became of a video, by its row and its file.
export async function now({ id, key }: Pick<Video, 'id' | 'key'>): Promise<Now> {
  const [row] = await query(sql<{ cleared: boolean; removed: boolean; waits: boolean }>`
    select original_purged_at is not null as cleared, original_removed_at is not null as removed,
           free_since is not null as waits
      from media_assets where id = ${id}`);
  if (row === undefined) throw new Error('the video has no row');
  const there = await store.has(key);
  if (!row.cleared) return !there ? 'file lost' : row.waits ? 'waits' : 'stored';
  if (!row.removed) return 'begun';
  return there ? 'cleared, file left' : 'cleared';
}

// In how many hours the file goes at the earliest, by the date that people see; null when there is none.
export async function hoursLeft({ mediaId }: Pick<Video, 'mediaId'>): Promise<number | null> {
  const response = await request('GET', `media/${mediaId}`);
  const { clearsOn } = (await response.json()) as { readonly clearsOn: string | null };
  return clearsOn === null ? null : (Date.parse(clearsOn) - Date.now()) / 3_600_000;
}
