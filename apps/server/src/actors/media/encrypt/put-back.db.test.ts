import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkFile,
  damagedAmong,
  markedOriginals,
  stillDamaged,
} from '../../../records/original-availability/stored-files.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import type { Kept, LookSetup } from '../check/testing.ts';
import type { Tenant } from '../testing/db.ts';
import {
  type ChangeOver,
  type ChangeOverSetup,
  changeOverOf,
  finalDelete,
  startChangeOver,
} from './testing.ts';

let s: LookSetup;
let over: ChangeOver;
let a: Tenant;
let b: Tenant;
let plainImage: ChangeOverSetup['plainImage'];
let twoImages: ChangeOverSetup['twoImages'];
let setup: ChangeOverSetup;

beforeAll(async () => {
  setup = await startChangeOver(await startTestDatabase(), 'put-back');
  ({ s, over, a, b, plainImage, twoImages } = setup);
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(() => setup.clear());

describe('files that somebody puts back after the change-over', () => {
  it('are encrypted by the next run, which only reads the first bytes of the others', async () => {
    const video = await s.video(a);
    const files = [await plainImage(), video, video.thumbnail, await s.logo(b)];
    const other = await s.image(a);
    await over.run();
    for (const file of files) await over.plain(file);
    const renew = vi.fn(over.store.renew);
    const check = vi.fn(over.store.check);
    await over.run({ store: { ...over.store, renew, check } });
    for (const file of files) expect(await over.formOf(file)).toBe(1);
    expect(await over.detail()).toEqual({ files: 5, encrypted: 4, damaged: 0, away: 0, failed: 0 });
    expect(renew.mock.calls.map(([key]) => key)).not.toContain(other.key);
    expect(check).not.toHaveBeenCalled();
    expect(await over.encrypted()).toBe(1);
  });

  it('are moved to the newest key when they are under an older one', async () => {
    const image = await plainImage();
    const next = changeOverOf(s, 2);
    await next.reset();
    await next.run();
    await s.deps.store.delete(image.key);
    await putBytes(over.store, image.key, image.bytes);
    expect(await next.formOf(image)).toBe(1);
    await next.run();
    expect(await next.formOf(image)).toBe(2);
  });

  it('are marked and stay as they are when they have other bytes', async () => {
    const [image] = [await plainImage(), await s.image(a)];
    await over.run();
    await over.plain(image, Buffer.from('other bytes'));
    await over.run();
    expect(await s.marked('media_assets', image)).toBe(true);
    expect(await over.formOf(image)).toBe('plain');
  });

  it('are marked when they can’t be read or are gone again', async () => {
    const [cut, gone, good] = [await s.image(a), await s.image(a), await s.image(b)];
    await over.run();
    const sealed = await readFile(join(s.fx.root, cut.key.slice(0, 2), cut.key));
    await over.plain(cut, sealed.subarray(0, 20));
    await over.store.delete(gone.key);
    await over.run();
    expect(await over.detail()).toMatchObject({ files: 3, encrypted: 0, away: 1 });
    expect(await s.marked('media_assets', cut)).toBe(true);
    expect(await s.marked('media_assets', gone)).toBe(true);
    expect(await s.marked('media_assets', good)).toBe(false);
  });

  it('have their turn in the next part when the time of a run is over', async () => {
    const [first, second] = await twoImages();
    await over.run();
    await over.plain(second);
    const stop = new AbortController();
    const formAt: typeof over.store.formAt = async (key) => {
      stop.abort();
      return await over.store.formAt(key);
    };
    await over.run({ store: { ...over.store, formAt } }, {}, stop.signal);
    const from = { workspaceId: a.workspaceId, key: first.key };
    expect(await over.waiting()).toEqual([{ from, version: 1, failed: null }]);
    await over.run({}, { from, version: 1 });
    expect(await over.formOf(second)).toBe(1);
  });
});

describe('a good plain file that comes back after the change-over', () => {
  const looked = (file: Kept, marked: boolean) =>
    checkFile(
      { ...s.deps, store: over.store },
      {
        workspaceId: a.workspaceId,
        kind: 'original',
        key: file.key,
        sha256: file.sha256,
        marked,
      },
    );

  it('is encrypted by the next look, which also takes its mark', async () => {
    const [image, other] = [await s.image(a), await s.image(a)];
    await over.run();
    for (const file of [image, other]) await over.plain(file);
    await s.mark('media_assets', image);
    await expect(over.store.open(image.key)).rejects.toThrow('not encrypted');
    expect(await looked(image, true)).toBe('good');
    expect(await looked(other, false)).toBe('good');
    expect(await s.marked('media_assets', image)).toBe(false);
    for (const file of [image, other]) {
      expect(await over.formOf(file)).toBe(1);
      expect(await over.store.open(file.key)).not.toBeNull();
    }
  });

  it('is encrypted before it loses its mark, also while plain files are still read', async () => {
    const image = await plainImage();
    await s.mark('media_assets', image);
    expect(await looked(image, true)).toBe('good');
    expect(await s.marked('media_assets', image)).toBe(false);
    expect(await over.formOf(image)).toBe(1);
  });

  it('is only encrypted by a look before or after the final delete of its workspace', async () => {
    const image = await plainImage();
    await s.mark('media_assets', image);
    await whileHeld(
      s.owner,
      finalDelete(a.workspaceId),
      () => looked(image, true),
      async () => expect(await over.formOf(image)).toBe('plain'),
    );
    expect(await over.formOf(image)).toBe(1);
    await over.plain(image);
    await s.mark('media_assets', image);
    await s.closed(a, 8 * 24);
    expect(await looked(image, true)).toBe('good');
    expect(await over.formOf(image)).toBe('plain');
    expect(await s.marked('media_assets', image)).toBe(true);
  });

  it('keeps its mark for a post and a preflight until a look has encrypted it', async () => {
    const image = await s.image(a);
    await over.run();
    await over.plain(image);
    await s.mark('media_assets', image);
    const { workspaceId } = a;
    const media = { workspaceId, mediaIds: [image.id] };
    const tenant = <T>(work: (trx: TenantDb) => Promise<T>) =>
      s.owner.withTenant(workspaceId, { kind: 'system' }, work);
    const marked = await tenant((trx) => markedOriginals(trx, media));
    expect(marked).toHaveLength(1);
    expect((await tenant((trx) => stillDamaged(trx, over.store, media))).size).toBe(0);
    expect((await damagedAmong({ tenant }, over.store, { workspaceId, marked })).size).toBe(0);
    expect(await s.marked('media_assets', image)).toBe(true);
    expect(await over.formOf(image)).toBe('plain');
  });

  it('is left alone while plain files are still read', async () => {
    const image = await plainImage();
    expect(await looked(image, false)).toBe('good');
    expect(await over.formOf(image)).toBe('plain');
  });
});
