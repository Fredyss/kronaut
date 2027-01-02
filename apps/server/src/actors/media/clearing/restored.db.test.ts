import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { call, db, login, stopPosts, store } from '../../../flow/posts/testing.ts';
import { markRestored } from '../../../testing/restore.ts';
import { look, uploadAgain } from './testing/files.ts';
import { clearingFirst, eventFirst } from './testing/order.ts';
import { now, pass, run, startAnew, tally } from './testing/runs.ts';
import { query, sent, startClearing, type Video, video } from './testing.ts';

let test: TestDatabase;
let clip: Video;

beforeAll(async () => {
  test = await startTestDatabase();
  await startClearing(test);
  await query(sql`create table kept_sessions as select * from sessions`);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const release = () =>
  query(sql`update instance_state set publishing_paused = false, paused_reason = null`);

// A restore ends every session, so the one that the tests share is put back. The video is one that the next run clears.
beforeEach(async () => {
  await release();
  await query(sql`insert into sessions select * from kept_sessions on conflict do nothing`);
  await startAnew();
  clip = await video();
  await sent(clip);
  await run();
  await pass(24.1);
});

// The server stops between the two steps of a clearing.
async function begin(): Promise<void> {
  const crash = { ...store, has: () => Promise.reject(new Error('the server stopped')) };
  await expect(run({ store: crash })).rejects.toThrow('"failed":1');
  expect(await now(clip)).toBe('begun');
}

async function damaged(): Promise<boolean | undefined> {
  const [row] = await query(sql<{ damaged: boolean }>`
    select damaged_at is not null as damaged from media_assets where id = ${clip.id}`);
  return row?.damaged;
}

const restore = () => markRestored(db, test.operatorUrl);

describe('after a restore', () => {
  it('nothing is cleared until a person confirms it, and then every wait starts again', async () => {
    await restore();
    await release();
    expect(await run()).toEqual(tally());
    await pass(1000);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    const confirmed = await call('POST', 'media-clearing/confirm', await login('owner'));
    expect(confirmed.status).toBe(200);
    expect(await now(clip)).toBe('stored');
    expect(await run()).toEqual(tally());
    await pass(23.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it('a clearing that had only begun before isn’t ended, and the file stays', async () => {
    await begin();
    await restore();
    await release();
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('cleared, file left');
  });

  // The clearing ended after the backup, and an upload put the file back later.
  it.each([
    ['by an upload', () => uploadAgain(clip)],
    ['by hand', async () => undefined],
  ])(
    'a good file that takes the place of a damaged one %s is still there after both jobs',
    async (_how, tell) => {
      await begin();
      await restore();
      await release();
      await store.delete(clip.key);
      await putBytes(store, clip.key, Buffer.from('other bytes'));
      expect(await run()).toEqual(tally());
      await look();
      expect(await now(clip)).toBe('cleared, file left');
      await store.put(clip.key, clip.bytes, clip.sha256);
      await tell();
      expect(await run()).toEqual(tally());
      await query(sql`delete from media_checks`);
      await look(8);
      expect(await now(clip)).toBe('stored');
      expect(await run()).toEqual(tally());
      expect(await damaged()).toBe(false);
      expect((await store.check(clip.key, clip.sha256)).state).toBe('good');
    },
  );

  it('a video that was cleared after the backup counts as damaged and isn’t cleared, until its file is back', async () => {
    await store.delete(clip.key);
    await restore();
    await release();
    await look();
    expect(await damaged()).toBe(true);
    await call('POST', 'media-clearing/confirm', await login('owner'));
    expect(await run()).toEqual(tally());
    await pass(1000);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('file lost');
    await store.put(clip.key, clip.bytes, clip.sha256);
    await uploadAgain(clip);
    expect(await damaged()).toBe(false);
    expect(await run()).toEqual(tally());
    await pass(24.1);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });
});

describe('a restore that is marked while a run is about to clear a video', () => {
  it('a moment before it keeps the file', async () => {
    const marked = ['security_events', "new.kind = 'instance.restored'"] as const;
    const [, counts] = await eventFirst(marked, clip, restore);
    expect(counts).toEqual(tally());
    expect(await now(clip)).toBe('waits');
  });

  // It may come between the two steps, and then the file stays.
  it('a moment later waits for that one video', async () => {
    await clearingFirst(restore);
    expect(await now(clip)).toMatch(/^cleared/);
  });
});
