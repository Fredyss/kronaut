import { startTestDatabase } from '@kronaut/db/testing';
import { type MediaStore, storedFilesIn } from '@kronaut/media';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { advisoryLock, whileHeld } from '../../../testing/lock-wait.ts';
import { mediaTrail, type Tenant } from '../testing/db.ts';
import { type Kept, type LookSetup, startLook } from './testing.ts';

let s: LookSetup;
let a: Tenant;

beforeAll(async () => {
  s = await startLook(await startTestDatabase(), 'cleared-look');
  ({ a } = s.fx);
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  await s.query(sql`delete from media_assets`);
  await s.query(sql`delete from media_checks`);
});

const cleared = () =>
  s.video(a, { original_purged_at: sql`now()`, original_removed_at: sql`now()` });
const inDays = (days: number) => () => Temporal.Now.instant().add({ hours: days * 24 });
const has = ({ key }: Kept) => s.deps.store.has(key);

async function isCleared({ id }: Kept): Promise<boolean> {
  const [row] = await s.query(
    sql<{
      cleared: boolean;
    }>`select original_purged_at is not null as cleared from media_assets where id = ${id}`,
  );
  return row?.cleared === true;
}

const undone = async (video: Kept) =>
  (await mediaTrail(s.fx.db, a, video.id)).filter(
    ({ action }) => action === 'media.clearing_undone',
  );

describe('a cleared video', () => {
  it('whose file is there after all is stored again', async () => {
    const video = await cleared();
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ undone: 1, removed: 0 });
    expect(await isCleared(video)).toBe(false);
    expect(await has(video)).toBe(true);
    expect(await undone(video)).toEqual([
      expect.objectContaining({ actor_kind: 'system', surface: 'worker', actor_id: null }),
    ]);
  });

  it('is encrypted before it is stored again, because the change-over passed it by', async () => {
    const video = await cleared();
    await s.deps.store.delete(video.key);
    await storedFilesIn(s.fx.root).putUnchecked(video.key, video.bytes);
    expect(await s.deps.store.check(video.key, video.sha256)).toMatchObject({ form: 'plain' });
    await s.look();
    expect(await isCleared(video)).toBe(false);
    expect(await s.deps.store.check(video.key, video.sha256)).toMatchObject({ form: 'newest' });
  });

  it('whose file is gone stays cleared, and nothing is marked', async () => {
    const video = await cleared();
    await s.damage(video, null);
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ undone: 0, damaged: 0 });
    expect(await isCleared(video)).toBe(true);
    expect(await s.marked('media_assets', video)).toBe(false);
    expect(await undone(video)).toEqual([]);
  });

  it('loses a file with other bytes after 7 days, and not before', async () => {
    const video = await cleared();
    await s.damage(video);
    expect(JSON.parse((await s.look({ now: inDays(6) })).detail).removed).toBe(0);
    expect(await has(video)).toBe(true);
    await s.query(sql`delete from media_checks`);
    expect(JSON.parse((await s.look({ now: inDays(8) })).detail).removed).toBe(1);
    expect(await has(video)).toBe(false);
    expect(await isCleared(video)).toBe(true);
  });

  it('keeps it while a restore waits for its release', async () => {
    const video = await cleared();
    await s.damage(video);
    await s.paused(() => s.look({ now: inDays(8) }));
    expect(await has(video)).toBe(true);
  });

  it('keeps a file that can’t be read', async () => {
    const video = await cleared();
    const store: MediaStore = {
      ...s.deps.store,
      check: async (key, ...rest) =>
        key === video.key
          ? { state: 'away', cause: new Error('no answer from the disk') }
          : await s.deps.store.check(key, ...rest),
    };
    await s.look({ store, now: inDays(8) });
    expect(await has(video)).toBe(true);
    expect(await isCleared(video)).toBe(true);
  });

  it('is left alone when an upload brought its original back while the look waited', async () => {
    const video = await cleared();
    await s.damage(video);
    await whileHeld(
      s.owner,
      async (trx) => {
        await advisoryLock(`media_key:${video.key}`)(trx);
        await sql`update media_assets set original_purged_at = null where id = ${video.id}`.execute(
          trx,
        );
      },
      () => s.look({ now: inDays(8) }),
      () => s.putBack(video),
    );
    expect(await has(video)).toBe(true);
    expect(await undone(video)).toEqual([]);
  });

  it('is only touched once an upload of its original is done with the key', async () => {
    const video = await cleared();
    await s.damage(video);
    await whileHeld(
      s.owner,
      advisoryLock(`media_key:${video.key}`),
      () => s.look({ now: inDays(8) }),
      () => s.putBack(video),
    );
    expect(await has(video)).toBe(true);
    expect(await isCleared(video)).toBe(false);
  });

  it('keeps a good file that an upload put there while the look read the wrong one', async () => {
    const video = await cleared();
    await s.damage(video);
    const { store } = s.deps;
    let seen = false;
    const check: MediaStore['check'] = async (key, ...rest) => {
      const found = await store.check(key, ...rest);
      if (key === video.key && !seen) {
        seen = true;
        await s.putBack(video);
      }
      return found;
    };
    await s.look({ store: { ...store, check }, now: inDays(8) });
    expect(await store.has(video.key)).toBe(true);
    expect(await isCleared(video)).toBe(false);
  });
});
