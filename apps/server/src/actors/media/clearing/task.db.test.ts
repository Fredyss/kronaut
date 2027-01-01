import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import { putBytes, TEST_SEALING } from '@kronaut/media/testing';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  db,
  owner,
  ownerId,
  SYSTEM,
  stopPosts,
  store,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { closeHoursAgo } from '../check/testing.ts';
import { now, pass, run, runAfterADay, startAnew, tally, turnOn } from './testing/runs.ts';
import { query, sent, startClearing, type Video, video } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startClearing(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(startAnew);

const setPause = (on: boolean) =>
  query(sql`update instance_state
               set publishing_paused = ${on}, paused_reason = ${on ? 'operator' : null}`);
const closed = (hoursAgo: number | null) =>
  owner.withActor(SYSTEM, (trx) => closeHoursAgo(trx, workspaceId, hoursAgo));

afterEach(async () => {
  await setPause(false);
  await closed(null);
  await query(sql`delete from workspace_exports`);
});

// Videos that the next run clears, in the order in which it takes them.
async function due(count = 1): Promise<readonly [Video, ...Video[]]> {
  const [first, ...others] = await Promise.all(Array.from({ length: count }, () => video()));
  if (first === undefined) throw new Error('no video');
  await sent(first, ...others);
  await run();
  await pass(24.1);
  return [first, ...others].sort((a, b) => (a.id < b.id ? -1 : 1)) as [Video, ...Video[]];
}

// A video whose file a crash left behind after the first step.
async function begun(): Promise<Video> {
  const [clip] = await due();
  const crash = { ...store, has: () => Promise.reject(new Error('the server stopped')) };
  await expect(run({ store: crash })).rejects.toThrow(JSON.stringify(tally({ failed: 1 })));
  expect(await now(clip)).toBe('begun');
  return clip;
}

const actionsOf = async ({ id }: Video) => {
  const rows = await query(sql<{ action: string }>`
    select action from audit_events where resource_id = ${id} order by occurred_at`);
  return rows.map(({ action }) => action);
};

const states = (clips: readonly Video[]) => Promise.all(clips.map(now));

async function thumbnailMarked({ id }: Video): Promise<boolean> {
  const rows = await query(sql`select from media_renditions
                                where media_asset_id = ${id} and damaged_at is not null`);
  return rows.length === 1;
}

describe('a run that takes too long', () => {
  it('begins no other video, still starts the clocks, and the next one goes on', async () => {
    const clips = await due(2);
    const later = await video();
    await sent(later);
    expect(await run({ limitMs: 0 })).toEqual(tally());
    expect(await states([...clips, later])).toEqual(['waits', 'waits', 'waits']);
    expect(await run()).toEqual(tally({ cleared: 2 }));
  });
});

describe('a clearing that stopped after its first step', () => {
  it('is ended by the next run', async () => {
    const clip = await begun();
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
    expect(await actionsOf(clip)).toEqual(['media.cleared']);
  });

  it.each([
    ['the setting was turned off', () => turnOn(null)],
    [
      'clearing waits to be confirmed',
      () => query(sql`update workspace_media_settings set paused_at = now()`),
    ],
    ['the workspace has no setting', () => query(sql`delete from workspace_media_settings`)],
    [
      'an export runs',
      () =>
        query(sql`insert into workspace_exports (workspace_id, requested_by_user_id)
                  values (${workspaceId}, ${ownerId})`),
    ],
  ])('is ended although %s', async (_although, happen) => {
    const clip = await begun();
    await happen();
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it.each([
    ['publishing is paused', () => setPause(true), () => setPause(false)],
    ['the workspace is closed', () => closed(1), () => closed(null)],
  ])('waits while %s', async (_while, happen, end) => {
    const clip = await begun();
    await happen();
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('begun');
    await end();
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it('is ended when the file is gone already, whatever became of the thumbnail', async () => {
    const clip = await begun();
    await store.delete(clip.key);
    await store.delete(clip.thumbnail.key);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it('is encrypted before it is taken back, because the change-over passed it by', async () => {
    const clip = await begun();
    await store.delete(clip.thumbnail.key);
    const states: string[] = [];
    const renew: MediaStore['renew'] = async (...given) => {
      states.push(await now(clip));
      return await store.renew(...given);
    };
    const renewing = vi.fn(renew);
    expect(await run({ store: { ...store, renew: renewing } })).toEqual(tally({ undone: 1 }));
    expect(renewing).toHaveBeenCalledExactlyOnceWith(clip.key, clip.sha256);
    expect(states).toEqual(['begun']);
  });

  it.each([
    ['can’t be read any more', (clip: Video) => store.delete(clip.thumbnail.key), true],
    [
      'has other bytes',
      async (clip: Video) => {
        await store.delete(clip.thumbnail.key);
        await putBytes(store, clip.thumbnail.key, Buffer.from('other bytes'));
      },
      true,
    ],
    [
      'has no row',
      (clip: Video) => query(sql`delete from media_renditions where media_asset_id = ${clip.id}`),
      false,
    ],
  ])('is taken back while its thumbnail %s', async (_while, happen, marked) => {
    const clip = await begun();
    await happen(clip);
    expect(await run()).toEqual(tally({ undone: 1 }));
    expect(await now(clip)).toBe('stored');
    expect(await actionsOf(clip)).toEqual(['media.cleared', 'media.clearing_undone']);
    expect(await thumbnailMarked(clip)).toBe(marked);
    await pass(1000);
    expect(await run()).toEqual(tally());
  });
});

describe('a run', () => {
  it('stops between two clearings that were begun once publishing is paused', async () => {
    const [clip, other] = await due(2);
    await query(sql`update media_assets set original_purged_at = now()
                     where id in (${clip.id}, ${(other as Video).id})`);
    const deleting = {
      ...store,
      delete: async (key: string) => {
        await store.delete(key);
        await setPause(true);
      },
    };
    expect(await run({ store: deleting })).toEqual(tally({ cleared: 1 }));
    expect(await states([clip, other as Video])).toEqual(['cleared', 'begun']);
  });

  it('leaves a video whose thumbnail turns out to be damaged, and marks the thumbnail', async () => {
    const [clip, other] = await due(2);
    await store.delete(clip.thumbnail.key);
    expect(await run()).toEqual(tally({ cleared: 1, left: 1 }));
    expect(await thumbnailMarked(clip)).toBe(true);
    expect(await states([clip, other as Video])).toEqual(['waits', 'cleared']);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('stored');
  });

  it('logs a file that can’t be deleted, goes on with the others and tries again', async () => {
    const [clip, other] = await due(2);
    const log = vi.fn();
    const cause = new Error('refused');
    const refusing = {
      ...store,
      delete: (key: string) => (key === clip.key ? Promise.reject(cause) : store.delete(key)),
    };
    const failed = JSON.stringify(tally({ cleared: 1, failed: 1 }));
    const logger = { error: log, info: vi.fn(), warn: vi.fn() } as unknown as Logger;
    await expect(run({ store: refusing, logger })).rejects.toThrow(failed);
    expect(await states([clip, other as Video])).toEqual(['begun', 'cleared']);
    expect(log.mock.calls).toEqual([
      [
        { err: cause, workspaceId, mediaId: clip.id, key: clip.key },
        'a video could not be cleared',
      ],
    ]);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  // While the file of the first video is deleted, something ends the work in this workspace.
  it.each([
    ['the setting is turned off', () => turnOn(null)],
    ['publishing is paused', () => setPause(true)],
    [
      'an export is requested',
      () =>
        query(sql`insert into workspace_exports (workspace_id, requested_by_user_id)
                  values (${workspaceId}, ${ownerId})`),
    ],
  ])('stops before the next video once %s', async (_once, happen) => {
    const [clip, other] = await due(2);
    const deleting = {
      ...store,
      delete: async (key: string) => {
        await store.delete(key);
        await happen();
      },
    };
    expect(await run({ store: deleting })).toEqual(tally({ cleared: 1 }));
    expect(await states([clip, other as Video])).toEqual(['cleared', 'waits']);
  });

  it('stops before the next video once the server is stopped', async () => {
    const [clip, other] = await due(2);
    const stop = new AbortController();
    const deleting = {
      ...store,
      delete: async (key: string) => {
        await store.delete(key);
        stop.abort();
      },
    };
    expect(await run({ store: deleting }, stop.signal)).toEqual(tally({ cleared: 1 }));
    expect(await states([clip, other as Video])).toEqual(['cleared', 'waits']);
  });

  it('begins nothing when the server is stopped already, not even a clock', async () => {
    const [clip] = await due();
    const later = await video();
    await sent(later);
    expect(await run({}, AbortSignal.abort())).toEqual(tally());
    expect(await states([clip, later])).toEqual(['waits', 'stored']);
  });

  it('leaves a video whose thumbnail is marked right after it was read', async () => {
    const [clip] = await due();
    const check: MediaStore['check'] = async (...given) => {
      const seen = await store.check(...given);
      await query(
        sql`update media_renditions set damaged_at = now() where media_asset_id = ${clip.id}`,
      );
      return seen;
    };
    expect(await run({ store: { ...store, check } })).toEqual(tally({ left: 1 }));
    expect(await now(clip)).toBe('waits');
  });

  it('starts no clock once the setting is turned off', async () => {
    const clip = await video();
    await sent(clip);
    // The transactions before it: whether the workspace is open, the visit, what was begun, and all videos.
    let transactions = 0;
    const turning: Database = {
      ...db,
      withTenant: async (ws, ...given) => {
        if (ws === workspaceId) transactions += 1;
        if (transactions === 5) await turnOn(null);
        return await db.withTenant(ws, ...given);
      },
    };
    expect(await run({ db: turning })).toEqual(tally());
    expect(transactions).toBe(5);
    expect(await now(clip)).toBe('stored');
  });

  it('doesn’t call it a failure when the server is stopped while it looks at the media folder', async () => {
    const [clip] = await due();
    const stop = new AbortController();
    const open: MediaStore['open'] = async (...given) => {
      stop.abort();
      return await store.open(...given);
    };
    expect(await run({ store: { ...store, open } }, stop.signal)).toEqual(tally());
    expect(await now(clip)).toBe('waits');
  });

  it('starts the clocks of many videos, a hundred at a time', async () => {
    const clips = await Promise.all(Array.from({ length: 104 }, () => video()));
    for (let at = 0; at < clips.length; at += 4) await sent(...clips.slice(at, at + 4));
    await run();
    expect(new Set(await states(clips))).toEqual(new Set(['waits']));
    await pass(24.1);
    expect(await run()).toEqual(tally({ cleared: 104 }));
  });

  it('visits the other workspaces although one of them fails', async () => {
    const [clip] = await due();
    const id = '00000000-0000-7000-8000-000000000000';
    await query(sql`
      insert into workspaces (organization_id, id, name, slug, timezone)
      select organization_id, ${id}, 'First', 'ws-first', timezone
        from workspaces where id = ${workspaceId}`);
    const failing: Database = {
      ...db,
      withTenant: (ws, ...given) => {
        if (ws === id) throw new Error('this one fails');
        return db.withTenant(ws, ...given);
      },
    };
    const failed = JSON.stringify(tally({ cleared: 1, failed: 1 }));
    await expect(run({ db: failing })).rejects.toThrow(failed);
    expect(await now(clip)).toBe('cleared');
  });
});

describe('a media folder', () => {
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'kronaut-clearing-'));
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  const refused = () => Promise.reject(Object.assign(new Error('refused'), { code: 'EACCES' }));
  const WRONG: readonly (readonly [string, () => MediaStore, RegExp])[] = [
    [
      'that is empty',
      () => createLocalStore(dir, TEST_SEALING),
      /^the media folder is empty or the wrong one: none of the stored files is there$/,
    ],
    [
      'that can’t be read',
      () => ({ ...store, open: refused }),
      /^none of the stored files can be read, although the media folder has them \(EACCES\)$/,
    ],
  ];

  it.each(WRONG)(
    '%s ends the run with the reason, and nothing is cleared',
    async (_folder, wrong, reason) => {
      const [clip] = await due();
      await expect(run({ store: wrong() })).rejects.toThrow(reason);
      expect(await now(clip)).toBe('waits');
      expect(await actionsOf(clip)).toEqual([]);
    },
  );

  it.each(WRONG)('%s doesn’t end a clearing that was begun', async (_folder, wrong, reason) => {
    const clip = await begun();
    await expect(run({ store: wrong() })).rejects.toThrow(reason);
    expect(await now(clip)).toBe('begun');
  });

  it('is looked at once, however many videos go', async () => {
    await due(3);
    // Each look ends with the first file that is there. Other tests leave rows without one, which can come before it.
    const found: string[] = [];
    const open: MediaStore['open'] = async (key, range) => {
      const file = await store.open(key, range);
      if (file !== null) found.push(key);
      return file;
    };
    expect(await run({ store: { ...store, open } })).toEqual(tally({ cleared: 3 }));
    expect(found).toHaveLength(1);
  });

  it('isn’t looked at while no file is about to go', async () => {
    const clip = await video();
    await sent(clip);
    const open = vi.fn(store.open);
    expect(await run({ store: { ...store, open } })).toEqual(tally());
    expect(open).not.toHaveBeenCalled();
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
  });
});
