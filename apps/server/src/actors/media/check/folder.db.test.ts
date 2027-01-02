import { join } from 'node:path';
import { startTestDatabase } from '@kronaut/db/testing';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { collectMedia } from '../gc.ts';
import type { Tenant } from '../testing/db.ts';
import { type Kept, type LookSetup, startLook } from './testing.ts';

const EMPTY = 'the media folder is empty or the wrong one: none of the stored files is there';
const UNREADABLE = 'none of the stored files can be read, although the media folder has them';

let s: LookSetup;
let a: Tenant;
let b: Tenant;

beforeAll(async () => {
  s = await startLook(await startTestDatabase(), 'folder');
  ({ a, b } = s.fx);
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  await s.query(sql`delete from media_assets`);
  await s.query(sql`delete from media_checks`);
});

const counts = (result: { detail: string }) => JSON.parse(result.detail) as Record<string, number>;
const marks = (files: readonly Kept[]) =>
  Promise.all(files.map((file) => s.marked('media_assets', file)));

// The store, with something that happens right after the first file was read in full.
function afterFirst(store: MediaStore, happens: () => void | Promise<void>): MediaStore {
  let first = true;
  return {
    ...store,
    async check(...given) {
      const seen = await store.check(...given);
      if (first) await happens();
      first = false;
      return seen;
    },
  };
}

it('marks nothing and says so when none of the files is there', async () => {
  const image = await s.image(a);
  const empty = createLocalStore(join(s.fx.root, 'empty'), TEST_SEALING);
  await expect(s.look({ store: empty })).rejects.toThrow(EMPTY);
  expect(await marks([image])).toEqual([false]);
  expect(await s.query(sql`select 1 from media_checks`)).toEqual([]);
});

it('marks nothing and says why when the files are there and none can be read', async () => {
  const files = [await s.image(a), await s.image(a), await s.image(b)];
  await expect(s.look({ store: s.shut('EACCES') })).rejects.toThrow(`${UNREADABLE} (EACCES)`);
  expect(await marks(files)).toEqual([false, false, false]);
});

it('marks nothing from the moment on at which the files go away', async () => {
  const files = [await s.image(a), await s.image(a), await s.image(b)];
  const store = afterFirst(s.deps.store, async () => {
    for (const file of files) await s.damage(file, null);
  });
  await expect(s.look({ store })).rejects.toThrow(EMPTY);
  expect(await marks(files)).toEqual([false, false, false]);
});

it('marks nothing from the moment on at which no file can be read any more', async () => {
  const files = [await s.image(a), await s.image(a), await s.image(b)];
  let broken = false;
  const store = afterFirst(
    s.shut('EIO', () => broken),
    () => {
      broken = true;
    },
  );
  await expect(s.look({ store })).rejects.toThrow(`${UNREADABLE} (EIO)`);
  expect(await marks(files)).toEqual([false, false, false]);
});

it('is the right one as soon as one file can be read, and the others are marked', async () => {
  const [missing, closed] = [await s.image(a), await s.image(a)];
  const good = await s.image(b);
  await s.damage(missing, null);
  const shut = s.shut('EACCES');
  const store: MediaStore = {
    ...s.deps.store,
    open: (key, range) => (key === closed.key ? shut : s.deps.store).open(key, range),
    check: (key, ...rest) => (key === closed.key ? shut : s.deps.store).check(key, ...rest),
  };
  expect(counts(await s.look({ store }))).toMatchObject({ files: 3, damaged: 2 });
  expect(await marks([missing, closed, good])).toEqual([true, true, false]);
});

it('looks for another file when the one that proved it was cleaned up meanwhile', async () => {
  const [first, second] = [await s.image(a), await s.image(a)].sort((x, y) =>
    x.key < y.key ? -1 : 1,
  );
  if (first === undefined || second === undefined) throw new Error('no images');
  await s.image(b);
  await s.damage(second, null);
  await s.query(
    sql`update media_assets set deleted_at = now() - interval '31 days' where id = ${first.id}`,
  );
  const store = afterFirst(s.deps.store, async () => {
    await collectMedia(s.fx.db, s.deps);
    expect(await s.deps.store.has(first.key)).toBe(false);
  });
  expect(counts(await s.look({ store }))).toMatchObject({ damaged: 1, failed: 0 });
  expect(await marks([second])).toEqual([true]);
});
