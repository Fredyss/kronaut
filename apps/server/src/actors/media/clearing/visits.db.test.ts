import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db, stopPosts, workspaceId } from '../../../flow/posts/testing.ts';
import {
  away,
  hoursLeft,
  now,
  pass,
  request,
  run,
  startAnew,
  tally,
  turnOn,
} from './testing/runs.ts';
import { moveTimes, query, sent, startClearing, type Video, video } from './testing.ts';
import { beginVisit, dueVideos } from './visit.ts';

let test: TestDatabase;
let clip: Video;

beforeAll(async () => {
  test = await startTestDatabase();
  await startClearing(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

// A video whose wait of a day begins now, long after the last change of the setting.
beforeEach(async () => {
  await startAnew();
  await pass(100);
  clip = await video();
  await sent(clip);
  await run();
});

async function goesAfter(hours: number): Promise<void> {
  expect(await hoursLeft(clip)).toBeCloseTo(hours, 1);
  await pass(hours - 0.1);
  expect(await run()).toEqual(tally());
  expect(await now(clip)).toBe('waits');
  await pass(0.2);
  expect(await run()).toEqual(tally({ cleared: 1 }));
  expect(await now(clip)).toBe('cleared');
}

const setPause = (on: boolean) =>
  query(sql`update instance_state
               set publishing_paused = ${on}, paused_reason = ${on ? 'operator' : null}`);

describe('time in which nobody looked', () => {
  it('counts for a wait up to 2 hours', async () => {
    await pass(22.2);
    await away(1.95);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });

  it('doesn’t count when it was longer, apart from an hour', async () => {
    await pass(20);
    await away(10);
    expect(await run()).toEqual(tally());
    await goesAfter(3);
  });

  it('is also that in which publishing was paused, however often the task ran', async () => {
    await pass(20);
    await setPause(true);
    await away(5);
    expect(await run()).toEqual(tally());
    await away(5);
    await setPause(false);
    expect(await run()).toEqual(tally());
    await goesAfter(3);
  });

  it('doesn’t count for the 24 hours after a change of the setting either', async () => {
    await turnOn(30);
    await pass(100);
    await turnOn(1);
    await pass(20);
    await away(10);
    expect(await run()).toEqual(tally());
    await goesAfter(3);
  });

  it('doesn’t count for these 24 hours either when the setting changed while publishing was paused', async () => {
    await turnOn(30);
    await pass(100);
    await setPause(true);
    await away(5);
    await turnOn(1);
    await away(40);
    expect(await run()).toEqual(tally());
    await setPause(false);
    expect(await run()).toEqual(tally());
    await goesAfter(24);
  });

  it('ends no wait either when it passes during a run', async () => {
    expect(await beginVisit(db, workspaceId)).toBe('clear');
    await away(240);
    expect(await dueVideos(db, workspaceId)).toEqual([]);
    expect(await run()).toEqual(tally());
    await goesAfter(23);
  });

  it('never moves the end of these 24 hours further away than they are long', async () => {
    await away(50);
    await turnOn(2);
    await run();
    await pass(48);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });
});

describe('the setting', () => {
  it('has changed only when the number of days is another one', async () => {
    await pass(24.1);
    await turnOn(1);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });

  it('shows no date while it is off, and starts no clock', async () => {
    const later = await video();
    await sent(later);
    await turnOn(null);
    expect(await run()).toEqual(tally());
    expect([await now(clip), await now(later)]).toEqual(['waits', 'stored']);
    expect(await hoursLeft(clip)).toBeNull();
  });
});

describe('more videos than a statement takes parameters', () => {
  const MANY = 66_000;

  beforeEach(async () => {
    await query(sql`
      insert into media_assets (workspace_id, kind, state, storage_key, sha256, mime, bytes, width, height,
                                duration_ms, free_since)
      select ${workspaceId}, 'video', 'ready', encode(sha256(n::text::bytea), 'hex'), sha256(n::text::bytea),
             'video/mp4', 1, 1, 1, 1, now()
        from generate_series(1, ${sql.lit(MANY)}) n`);
  });

  afterEach(async () => {
    await moveTimes(sql`delete from media_assets where bytes = 1`);
  });

  const waiting = async () => {
    const [row] = await query(sql<{ count: number }>`
      select count(*)::int as count from media_assets where bytes = 1 and free_since is not null`);
    return row?.count;
  };

  it('wait longer after a time in which nobody looked, and all start again', async () => {
    expect(await waiting()).toBe(MANY);
    await query(sql`update workspace_media_settings set visited_at = now() - interval '10 hours'`);
    expect(await beginVisit(db, workspaceId)).toBe('clear');
    expect(await waiting()).toBe(MANY);
    await turnOn(null);
    await turnOn(1);
    expect(await waiting()).toBe(0);
  });
});

describe('while clearing waits to be confirmed', () => {
  beforeEach(async () => {
    await query(sql`update workspace_media_settings set paused_at = now()`);
  });

  it('there is no date, and no clock starts', async () => {
    const later = await video();
    await sent(later);
    expect(await run()).toEqual(tally());
    expect([await now(clip), await now(later)]).toEqual(['waits', 'stored']);
    expect(await hoursLeft(clip)).toBeNull();
  });

  it('turning it off and on again confirms it too', async () => {
    await turnOn(null);
    await turnOn(1);
    expect(await now(clip)).toBe('stored');
    await run();
    await goesAfter(24);
  });

  it('is confirmed once, and doing it again changes no wait', async () => {
    await request('POST', 'media-clearing/confirm');
    expect(await now(clip)).toBe('stored');
    await run();
    await pass(20);
    await request('POST', 'media-clearing/confirm');
    await goesAfter(4);
  });
});
