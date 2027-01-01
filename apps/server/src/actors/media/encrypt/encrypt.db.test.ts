import { randomBytes } from 'node:crypto';
import { truncate } from 'node:fs/promises';
import { join } from 'node:path';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase } from '@kronaut/db/testing';
import { createLocalStore, mediaKeys, NoRoomError } from '@kronaut/media';
import { putBytes, TEST_SEALING } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  checkFile,
  damagedAmong,
  markedOriginals,
  stillDamaged,
} from '../../../records/original-availability/stored-files.ts';
import { advisoryLock, whileHeld } from '../../../testing/lock-wait.ts';
import { type Kept, type LookSetup, startLook } from '../check/testing.ts';
import type { Tenant } from '../testing/db.ts';
import { type ChangeOver, changeOverOf } from './testing.ts';

let s: LookSetup;
let over: ChangeOver;
let a: Tenant;
let b: Tenant;

beforeAll(async () => {
  const test = await startTestDatabase();
  s = await startLook(test, 'encrypt');
  ({ a, b } = s.fx);
  await installJobQueue(test.ownerUrl, s.owner);
  over = changeOverOf(s);
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  await s.query(sql`truncate media_assets, brand_logos cascade`);
  await s.query(sql`delete from cron_runs`);
  await s.query(
    sql`select graphile_worker.remove_job(key) from graphile_worker.jobs where key is not null`,
  );
  await s.closed(a, null);
  await s.closed(b, null);
  await over.reset();
});

const waiting = () =>
  s.query(sql<{ from: unknown; version: number; failed: string | null }>`
    select payload->'from' as "from", (payload->>'version')::int as version,
           payload->>'failed' as failed
      from graphile_worker._private_jobs where key = 'media_encrypt'`);

async function plainImage(tenant = a): Promise<Kept> {
  const image = await s.image(tenant);
  await over.plain(image);
  return image;
}

async function detail(): Promise<Record<string, unknown>> {
  const { outcome, detail: text } = await over.lastRun();
  expect(outcome).toBe('ok');
  return JSON.parse(text) as Record<string, unknown>;
}

describe('the change-over to encrypted files', () => {
  it('encrypts originals, thumbnails and logos of every workspace, also a closed one', async () => {
    const video = await s.video(a);
    const files = [await s.image(a), video, video.thumbnail, await s.logo(b)];
    for (const file of files) await over.plain(file);
    await s.closed(b, 24);
    await over.run();
    for (const file of files) expect(await over.formOf(file)).toBe(1);
    expect(await over.encrypted()).toBe(1);
    expect(over.told).toHaveBeenCalledOnce();
    expect(await detail()).toEqual({ done: true });
  });

  it('is done at once on a server without any media, and doesn’t begin again', async () => {
    await over.run();
    expect(await over.encrypted()).toBe(1);
    await plainImage();
    const renew = vi.fn(over.store.renew);
    await over.run({ store: { ...over.store, renew } });
    expect(renew).not.toHaveBeenCalled();
  });

  it('moves the files to a new key version', async () => {
    const image = await plainImage();
    await over.run();
    const next = changeOverOf(s, 2);
    await next.reset();
    await next.run();
    expect(await next.formOf(image)).toBe(2);
    expect(await next.encrypted()).toBe(2);
  });

  it('is over for a server on an older key once another one is done with the newer', async () => {
    const image = await plainImage();
    const next = changeOverOf(s, 2);
    await next.reset();
    await next.run();
    const renew = vi.fn(over.store.renew);
    await over.run({ store: { ...over.store, renew } });
    expect(renew).not.toHaveBeenCalled();
    expect(await next.formOf(image)).toBe(2);
    expect(await detail()).toEqual({ done: true });
    expect(await next.encrypted()).toBe(2);
  });

  it('marks a plain file with other bytes, leaves it as it is, and ends', async () => {
    const image = await s.image(a);
    await over.plain(image, Buffer.from('other bytes'));
    await over.run();
    expect(await over.formOf(image)).toBe('plain');
    expect(await s.marked('media_assets', image)).toBe(true);
    expect(await over.encrypted()).toBe(1);
  });

  it('marks an encrypted file that doesn’t open', async () => {
    const [image] = [await s.image(a), await s.image(a)];
    await truncate(join(s.fx.root, image.key.slice(0, 2), image.key), 70);
    await over.run();
    expect(await s.marked('media_assets', image)).toBe(true);
    expect(await over.encrypted()).toBe(1);
  });

  it('marks every file when all were under keys that are lost for good, and ends', async () => {
    const files = [await s.image(a), await s.logo(a)] as const;
    const lost = { ...TEST_SEALING, keys: mediaKeys(new Map([[7, randomBytes(32)]])) };
    const before = createLocalStore(s.fx.root, lost);
    for (const { key, bytes } of files) {
      await s.deps.store.delete(key);
      await putBytes(before, key, bytes);
    }
    await over.run();
    expect(await s.marked('media_assets', files[0])).toBe(true);
    expect(await s.marked('brand_logos', files[1])).toBe(true);
    expect(await over.encrypted()).toBe(1);
  });

  it('takes the mark from a good file that it finds', async () => {
    const image = await plainImage();
    await s.mark('media_assets', image);
    await over.run();
    expect(await s.marked('media_assets', image)).toBe(false);
    expect(await over.formOf(image)).toBe(1);
  });
});

describe('the change-over doesn’t end', () => {
  it('before a missing file has been marked for 7 days', async () => {
    const [image] = [await s.image(a), await s.image(a)];
    await s.damage(image, null);
    await over.run();
    expect(await s.marked('media_assets', image)).toBe(true);
    expect(await detail()).toMatchObject({ waitsFor: 'missing_file', away: 1 });
    expect(await over.encrypted()).toBeNull();
    const marked = (days: number) =>
      s.query(sql`update media_assets set damaged_at = now() - make_interval(days => ${days}::int)
                   where id = ${image.id}`);
    await marked(6);
    await over.run();
    expect(await over.encrypted()).toBeNull();
    await marked(8);
    await over.run();
    expect(await over.encrypted()).toBe(1);
  });

  it('before the files of a workspace whose 7 days are over are gone', async () => {
    const image = await plainImage(b);
    await s.closed(b, 8 * 24);
    await over.run();
    expect(await over.formOf(image)).toBe('plain');
    expect(await detail()).toMatchObject({ waitsFor: 'closed_workspace', files: 0 });
    expect(await over.encrypted()).toBeNull();
    await s.closed(b, null);
    await over.run();
    expect(await over.encrypted()).toBe(1);
  });

  it('while the files of a workspace can’t be read in the last pass', async () => {
    const image = await plainImage();
    let walked = false;
    const renew: typeof over.store.renew = async (...given) => {
      walked = true;
      return await over.store.renew(...given);
    };
    const withTenant: typeof s.deps.db.withTenant = async (id, ...rest) => {
      if (walked && id === b.workspaceId) throw new Error('no answer');
      return await s.deps.db.withTenant(id, ...rest);
    };
    const db = { ...s.deps.db, withTenant };
    await over.run({ db, store: { ...over.store, renew } }).catch(() => undefined);
    expect(await over.formOf(image)).toBe(1);
    expect(await over.encrypted()).toBeNull();
  });

  it('while a part of an upload, an export or a temporary file is plain', async () => {
    const encrypting = { version: 1, holdsPlain: async () => true, tellMediaServer: over.told };
    await over.run({ encrypting });
    expect(await detail()).toMatchObject({ waitsFor: 'temporary_file' });
    expect(await over.encrypted()).toBeNull();
    expect(over.told).not.toHaveBeenCalled();
  });

  it('when a file fails, but the others have their turn', async () => {
    const [bad, good] = [await plainImage(), await plainImage(b)];
    const renew: typeof over.store.renew = async (key, ...given) => {
      if (key === bad.key) throw new Error('no luck');
      return await over.store.renew(key, ...given);
    };
    await expect(over.run({ store: { ...over.store, renew } })).rejects.toThrow('"failed":1');
    expect(await over.formOf(good)).toBe(1);
    expect(await over.encrypted()).toBeNull();
    expect(await waiting()).toEqual([]);
  });

  it('and nothing is marked when none of the files is in the folder', async () => {
    const image = await s.image(a);
    await s.damage(image, null);
    await expect(over.run()).rejects.toThrow('the media folder is empty or the wrong one');
    expect(await s.marked('media_assets', image)).toBe(false);
    expect(await over.encrypted()).toBeNull();
  });

  it('and it waits for the next day when the disk has no room', async () => {
    const [first, second] = [await plainImage(), await plainImage()];
    const renew = vi.fn(async () => {
      throw new NoRoomError();
    });
    const run = over.run({ store: { ...over.store, renew } });
    await expect(run).rejects.toThrow('too little free disk space');
    expect(renew).toHaveBeenCalledOnce();
    expect([await over.formOf(first), await over.formOf(second)]).toEqual(['plain', 'plain']);
    expect(await waiting()).toEqual([]);
    expect((await over.lastRun()).outcome).toBe('error');
  });
});

describe('a long change-over', () => {
  it('goes on after the last file it did', async () => {
    const [first, second] = [await plainImage(), await plainImage()].sort((x, y) =>
      x.key < y.key ? -1 : 1,
    ) as [Kept, Kept];
    const stop = new AbortController();
    const renew: typeof over.store.renew = async (...given) => {
      const done = await over.store.renew(...given);
      stop.abort();
      return done;
    };
    await over.run({ store: { ...over.store, renew } }, {}, stop.signal);
    expect([await over.formOf(first), await over.formOf(second)]).toEqual([1, 'plain']);
    const from = { workspaceId: a.workspaceId, key: first.key };
    expect(await waiting()).toEqual([{ from, version: 1, failed: null }]);
    expect(await over.encrypted()).toBeNull();

    const again = vi.fn(over.store.renew);
    await over.run({ store: { ...over.store, renew: again } }, { from, version: 1 });
    expect(again.mock.calls.map(([key]) => key)).toEqual([second.key]);
    expect(await over.encrypted()).toBe(1);
  });

  it('can be stopped in its last pass too', async () => {
    const [image] = [await s.image(a), await plainImage()];
    await s.damage(image, null);
    const stop = new AbortController();
    const signals: (AbortSignal | undefined)[] = [];
    const renew: typeof over.store.renew = async (key, sha256, given) => {
      signals.push(given?.signal);
      return await over.store.renew(key, sha256, given);
    };
    await over.run({ store: { ...over.store, renew } }, {}, stop.signal);
    expect(await detail()).toMatchObject({ waitsFor: 'missing_file' });
    expect(signals.length).toBeGreaterThan(2);
    stop.abort();
    expect(signals.every((signal) => signal?.aborted === true)).toBe(true);
  });

  it('begins again when a key came meanwhile', async () => {
    const image = await plainImage();
    const from = { workspaceId: a.workspaceId, key: 'ff' };
    await over.run({}, { from, version: 7 });
    expect(await over.formOf(image)).toBe(1);
  });

  it('never ends when an earlier part failed', async () => {
    const run = over.run({}, { from: null, version: 1, failed: 'a file failed' });
    await expect(run).rejects.toThrow('a file failed');
    expect(await over.encrypted()).toBeNull();
  });
});

describe('a file that goes away while it is encrypted', () => {
  const during = (happens: () => Promise<unknown>) => {
    const renew: typeof over.store.renew = (key, sha256, given) =>
      over.store.renew(key, sha256, {
        ...given,
        place: async (replace) => {
          await happens();
          return (await given?.place?.(replace)) ?? false;
        },
      });
    return over.run({ store: { ...over.store, renew } });
  };

  it('doesn’t come back when its video was cleared', async () => {
    const video = await s.video(a);
    await over.plain(video);
    await during(async () => {
      await s.query(sql`update media_assets set original_purged_at = now(),
                               original_removed_at = now() where id = ${video.id}`);
      await over.store.delete(video.key);
    });
    expect(await over.formOf(video)).toBe('gone');
    expect(await s.marked('media_assets', video)).toBe(false);
  });

  it('doesn’t come back when its logo was removed', async () => {
    const logo = await s.logo(a);
    await over.plain(logo);
    await during(async () => {
      await s.query(sql`delete from brand_logos where id = ${logo.id}`);
      await over.store.delete(logo.key);
    });
    expect(await over.formOf(logo)).toBe('gone');
  });

  it('is marked when only the file is gone, and the change-over waits for it', async () => {
    const [image] = [await plainImage(), await s.image(a)];
    await during(() => over.store.delete(image.key));
    expect(await over.formOf(image)).toBe('gone');
    expect(await s.marked('media_assets', image)).toBe(true);
    expect(await detail()).toMatchObject({ waitsFor: 'missing_file', away: 1 });
  });

  it('is only replaced once an upload of it is done with the key', async () => {
    const image = await plainImage();
    await whileHeld(
      s.owner,
      advisoryLock(`media_key:${image.key}`),
      () => over.run(),
      async () => expect(await over.formOf(image)).toBe('plain'),
    );
    expect(await over.formOf(image)).toBe(1);
  });

  it('is left as it is once its row or its workspace is to go', async () => {
    const image = await plainImage(b);
    await during(() => s.closed(b, 8 * 24));
    expect(await over.formOf(image)).toBe('plain');
    expect(await detail()).toMatchObject({ waitsFor: 'closed_workspace' });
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

  it('keeps its mark for a post, a preflight and a download until a look has encrypted it', async () => {
    const image = await plainImage();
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
