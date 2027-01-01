import { randomBytes, randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { startTestDatabase } from '@kronaut/db/testing';
import type { MediaStore } from '@kronaut/media';
import { stagePart } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { removeIfUnreferenced } from '../../../records/original-availability/key-lock.ts';
import type { Tenant } from '../testing/db.ts';
import { type Kept, type LookSetup, startLook } from './testing.ts';

let s: LookSetup;
let a: Tenant;
let b: Tenant;

beforeAll(async () => {
  s = await startLook(await startTestDatabase(), 'look');
  const [first, second] = [s.fx.a, s.fx.b].sort((x, y) => (x.workspaceId < y.workspaceId ? -1 : 1));
  if (first === undefined || second === undefined) throw new Error('no workspaces');
  [a, b] = [first, second];
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  await s.query(sql`delete from media_assets`);
  await s.query(sql`delete from brand_logos`);
  await s.query(sql`delete from media_checks`);
});

afterEach(() => vi.clearAllMocks());

const counts = (result: { detail: string }) => JSON.parse(result.detail) as Record<string, number>;

async function placeOf({ workspaceId }: Tenant) {
  const [row] = await s.query(
    sql<{ done: boolean; next_key: string | null }>`
      select checked_at is not null as done, next_key from media_checks
       where workspace_id = ${workspaceId}`,
  );
  return row;
}

async function lookedHoursAgo({ workspaceId }: Tenant, hours: number) {
  await s.query(sql`
    update media_checks set checked_at = now() - make_interval(hours => ${hours})
     where workspace_id = ${workspaceId}`);
}

// Which files a look read, and in which order. It calls back before each one.
function watched(before: (key: string, count: number) => void | Promise<void> = () => undefined) {
  const read: string[] = [];
  const { store } = s.deps;
  const check: MediaStore['check'] = async (key, ...rest) => {
    await before(key, read.length);
    const seen = await store.check(key, ...rest);
    if (read.at(-1) !== key) read.push(key);
    return seen;
  };
  return { read, store: { ...store, check } };
}

describe('the weekly look', () => {
  it('finds nothing to say on a new server without media', async () => {
    const result = await s.look();
    expect(result).toMatchObject({ next: null, failed: false });
    expect(counts(result).files).toBe(0);
    expect(await placeOf(a)).toEqual({ done: true, next_key: null });
  });

  it('marks every original, thumbnail and logo that is missing or has other bytes', async () => {
    const [good, missing] = [await s.image(a), await s.image(a)];
    const damaged = await s.video(b, { original_purged_at: null });
    const logo = await s.logo(b);
    await s.damage(missing, null);
    await s.damage(damaged);
    await s.damage(damaged.thumbnail);
    await s.damage(logo, null);
    const result = await s.look();
    expect(counts(result)).toMatchObject({ files: 5, damaged: 4, failed: 0 });
    expect(result.failed).toBe(false);
    expect(await s.marked('media_assets', good)).toBe(false);
    expect(await s.marked('media_assets', missing)).toBe(true);
    expect(await s.marked('media_assets', damaged)).toBe(true);
    expect(await s.marked('media_renditions', damaged.thumbnail)).toBe(true);
    expect(await s.marked('brand_logos', logo)).toBe(true);
  });

  it('comes again after a week, and not before', async () => {
    await s.image(a);
    expect(counts(await s.look()).files).toBe(1);
    expect(counts(await s.look()).files).toBe(0);
    await lookedHoursAgo(a, 155);
    expect(counts(await s.look()).files).toBe(0);
    await lookedHoursAgo(a, 157);
    expect(counts(await s.look()).files).toBe(1);
  });

  it('goes on where it was stopped', async () => {
    const files = [await s.image(a), await s.image(a), await s.image(a), await s.image(b)];
    const inOrder = files.slice(0, 3).map(({ key }) => key);
    inOrder.sort();
    const stop = new AbortController();
    const first = watched((_, count) => {
      if (count === 2) stop.abort();
    });
    const stopped = await s.look({ store: first.store, signal: stop.signal });
    expect(stopped).toMatchObject({ next: 'weekly', failed: false });
    expect(first.read).toEqual(inOrder.slice(0, 2));
    expect(await placeOf(a)).toEqual({ done: false, next_key: inOrder[1] });
    const second = watched();
    expect((await s.look({ store: second.store, from: 'weekly' })).next).toBeNull();
    expect(second.read).toEqual([inOrder[2], files[3]?.key]);
    expect(await placeOf(a)).toEqual({ done: true, next_key: null });
  });

  it('goes on at once when it is stopped before the first file', async () => {
    await s.image(a);
    const result = await s.look({ signal: AbortSignal.abort() });
    expect(result).toMatchObject({ next: 'start', failed: false });
    expect(counts(await s.look()).files).toBe(1);
  });

  it('starts anew after a restore', async () => {
    const files = [await s.image(a), await s.image(a)];
    const last = files.map(({ key }) => key).sort()[1];
    await s.query(
      sql`insert into media_checks (workspace_id, next_key) values (${a.workspaceId}, ${last})`,
    );
    const before = watched();
    await s.look({ store: before.store });
    expect(before.read).toEqual([]);
    await s.query(sql`select instance_mark_restored()`);
    const after = watched();
    await s.look({ store: after.store });
    expect(after.read).toHaveLength(2);
  });

  it('keeps no place in a row that a restore took away while it ran', async () => {
    await s.image(a);
    const { store } = watched(async () => {
      await s.query(sql`delete from media_checks`);
    });
    await s.look({ store });
    expect(await placeOf(a)).toBeUndefined();
  });

  it('goes through more files than one page holds, and keeps its place after each page', async () => {
    const { workspaceId } = a;
    await s.query(sql`
      insert into media_assets (workspace_id, kind, state, storage_key, sha256, mime, bytes)
      select ${workspaceId}, 'image', 'ready', encode(sha256(n::text::bytea), 'hex'), sha256('x'), 'image/png', 1
        from generate_series(1, 401) n`);
    const places: (string | null | undefined)[] = [];
    let count = 0;
    const store: MediaStore = {
      ...s.deps.store,
      open: async () => ({ stream: Readable.from(['x']), size: 1 }),
      check: async () => {
        count += 1;
        if (count === 200 || count === 201 || count === 401)
          places.push((await placeOf(a))?.next_key);
        return { state: 'good', form: 'newest' };
      },
    };
    expect(counts(await s.look({ store })).files).toBe(401);
    expect(places[0]).toBeNull();
    expect(places[1]).toMatch(/^[0-9a-f]{64}$/);
    expect((places[2] ?? '') > (places[1] ?? '')).toBe(true);
  });

  it('goes on after a file that can’t be looked at, and the run then counts as failed', async () => {
    const files = [await s.image(a), await s.image(a)];
    const [first] = files.map(({ key }) => key).sort();
    const { read, store } = watched((key) => {
      if (key === first) throw new Error('the database is away');
    });
    const result = await s.look({ store });
    expect(result).toMatchObject({ next: null, failed: true });
    expect(counts(result)).toMatchObject({ files: 2, failed: 1 });
    expect(read).toHaveLength(1);
    expect(s.log.error).toHaveBeenCalledWith(
      expect.objectContaining({ key: first }),
      'a stored file could not be looked at',
    );
  });

  it('visits a closed workspace, but not once its 7 days are over', async () => {
    const image = await s.image(b);
    await s.image(a);
    await s.damage(image, null);
    await s.closed(b, 169);
    await s.look();
    expect(await s.marked('media_assets', image)).toBe(false);
    await s.closed(b, 167);
    await s.query(sql`delete from media_checks`);
    await s.look();
    expect(await s.marked('media_assets', image)).toBe(true);
    await s.closed(b, null);
  });

  it('passes over a workspace that was deleted since the workspaces were listed', async () => {
    for (const tenant of [a, b]) await s.image(tenant);
    const { db } = s.deps;
    const listed = [a.workspaceId, randomUUID(), b.workspaceId];
    const sweeps = { ...db.sweeps, workspaces: async () => listed };
    const result = await s.look({ db: { ...db, sweeps } });
    expect(result).toMatchObject({ next: null, failed: false });
    expect(counts(result)).toMatchObject({ files: 2, failed: 0 });
  });

  it.each(['good', 'marked'])(
    'misses no %s file that was removed with its row since the page was listed',
    async (before) => {
      const files = [await s.image(a), await s.image(a), await s.image(a)];
      if (before === 'marked') await s.mark('media_assets', files[0] as Kept);
      const { store } = watched(async (_, count) => {
        if (count > 0) return;
        await s.query(sql`delete from media_assets`);
        for (const { key } of files) await s.deps.store.delete(key);
        await s.image(b);
      });
      const result = await s.look({ store });
      expect(counts(result)).toMatchObject({ damaged: 0, failed: 0 });
      expect(s.log.error).not.toHaveBeenCalled();
    },
  );

  it('misses no file of a workspace whose 7 days ended meanwhile', async () => {
    const files = [await s.image(a), await s.image(a)];
    await s.image(b);
    const { store } = watched(async (_, count) => {
      if (count > 0) return;
      await s.closed(a, 169);
      for (const { key } of files) await s.deps.store.delete(key);
    });
    const result = await s.look({ store });
    await s.closed(a, null);
    expect(counts(result)).toMatchObject({ damaged: 0, failed: 0 });
    expect(s.log.error).not.toHaveBeenCalled();
  });

  it('removes the parts that a rejected upload left behind, and no others', async () => {
    const [rejected, processing] = [randomBytes(32), randomBytes(32)].map((key) =>
      key.toString('hex'),
    );
    if (rejected === undefined || processing === undefined) throw new Error('no keys');
    const { staging } = s.deps;
    for (const [key, state] of [
      [rejected, 'rejected'],
      [processing, 'processing'],
    ] as const) {
      await stagePart(staging, { key, part: 1 }, Buffer.from('part'));
      await s.query(sql`
        insert into media_assets (workspace_id, kind, state, storage_key)
        values (${a.workspaceId}, 'video', ${state}, ${key})`);
    }
    await s.paused(() => s.look());
    expect((await staging.parts(rejected)).size).toBe(1);
    await s.query(sql`delete from media_checks`);
    await s.look();
    expect((await staging.parts(rejected)).size).toBe(0);
    expect((await staging.parts(processing)).size).toBe(1);
    expect(await readdir(join(s.fx.root, '.staging'))).not.toContain(rejected);
  });
});

describe('removing a file', () => {
  it('spares one that a row still names, whichever kind it is', async () => {
    const [image, video, logo] = [await s.image(a), await s.video(a), await s.logo(a)];
    const { db, store } = s.deps;
    for (const { key } of [image, video, video.thumbnail, logo]) {
      expect(await removeIfUnreferenced(db, store, a.workspaceId, key)).toBe(false);
      expect(await store.has(key)).toBe(true);
    }
    await s.query(sql`delete from brand_logos`);
    expect(await removeIfUnreferenced(db, store, a.workspaceId, logo.key)).toBe(true);
    expect(await store.has(logo.key)).toBe(false);
  });
});

describe('the daily look', () => {
  it('reads every marked file and empties the mark of one that is good again', async () => {
    const [back, still, unmarked] = [await s.image(a), await s.image(a), await s.logo(b)];
    await s.damage(back, null);
    await s.damage(still);
    await s.look();
    await s.putBack(back);
    const { read, store } = watched();
    expect(counts(await s.look({ store }))).toMatchObject({ files: 2, damaged: 1 });
    expect(read.sort()).toEqual([back.key, still.key].sort());
    expect(read).not.toContain(unmarked.key);
    expect(await s.marked('media_assets', back)).toBe(false);
    expect(await s.marked('media_assets', still)).toBe(true);
  });

  it('goes on after the marked file at which it was stopped', async () => {
    const files = [await s.image(a), await s.image(a), await s.image(b)];
    for (const file of files) await s.mark('media_assets', file);
    const [first, second] = files
      .slice(0, 2)
      .map(({ key }) => key)
      .sort();
    await s.query(
      sql`insert into media_checks (workspace_id, checked_at) values (${a.workspaceId}, now()), (${b.workspaceId}, now())`,
    );
    const stop = new AbortController();
    const stopping = watched((key) => {
      if (key === second) stop.abort();
    });
    const stopped = await s.look({ store: stopping.store, signal: stop.signal });
    expect(stopped.next).toEqual({ workspaceId: a.workspaceId, key: first });
    const { read, store } = watched();
    expect((await s.look({ store, from: stopped.next ?? 'start' })).next).toBeNull();
    expect(read).toEqual([second, files[2]?.key]);
  });
});
