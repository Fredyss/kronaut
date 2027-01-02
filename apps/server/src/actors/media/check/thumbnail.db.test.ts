import { createHash } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { startTestDatabase } from '@kronaut/db/testing';
import type { MediaStore } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { advisoryLock, whileHeld } from '../../../testing/lock-wait.ts';
import { collectMedia } from '../gc.ts';
import type { Tenant } from '../testing/db.ts';
import { closeHoursAgo, type KeptVideo, type LookSetup, startLook } from './testing.ts';

let s: LookSetup;
let a: Tenant;

beforeAll(async () => {
  s = await startLook(await startTestDatabase(), 'thumbnail');
  ({ a } = s.fx);
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  await s.query(sql`delete from media_assets`);
  await s.query(sql`delete from media_checks`);
  await s.drawing(32);
});

async function thumbnailOf(video: KeptVideo) {
  const [row] = await s.query(sql<{ key: string; sha256: Buffer; bytes: string; damaged: boolean }>`
    select storage_key as key, sha256, bytes, damaged_at is not null as damaged
      from media_renditions where media_asset_id = ${video.id}`);
  if (row === undefined) throw new Error('no thumbnail');
  return row;
}

async function fileOf(key: string): Promise<Buffer | null> {
  const opened = await s.deps.store.open(key);
  return opened === null ? null : await buffer(opened.stream);
}

async function withDamagedThumbnail(columns?: Record<string, unknown>): Promise<KeptVideo> {
  const video = await s.video(a, columns);
  await s.damage(video.thumbnail);
  return video;
}

async function deletedLongAgo({ id }: KeptVideo) {
  await s.query(
    sql`update media_assets set deleted_at = now() - interval '31 days' where id = ${id}`,
  );
}

const storedFiles = async () =>
  (await readdir(s.fx.root, { recursive: true })).filter((path) => /\/[0-9a-f]{64}/.test(path));
// The folder comes with the first temporary file.
const incoming = () => readdir(join(s.fx.root, '.staging', '.incoming')).catch(() => []);

describe('a damaged thumbnail', () => {
  it('is made anew from the original under a key of its own, and the old file goes', async () => {
    const video = await withDamagedThumbnail();
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ files: 2, remade: 1, damaged: 0 });
    const made = await thumbnailOf(video);
    expect(made.key).not.toBe(video.thumbnail.key);
    expect(made.damaged).toBe(false);
    const file = await fileOf(made.key);
    expect(file?.subarray(8, 12).toString()).toBe('WEBP');
    expect(
      createHash('sha256')
        .update(file ?? '')
        .digest()
        .equals(made.sha256),
    ).toBe(true);
    expect(Number(made.bytes)).toBe(file?.byteLength);
    expect(await s.lastRead()).toEqual(video.bytes);
    expect(await s.deps.store.has(video.thumbnail.key)).toBe(false);
    expect(await incoming()).toEqual([]);
  });

  it('is put back under its key when the picture is the same as before', async () => {
    const video = await withDamagedThumbnail();
    await s.look();
    const first = await thumbnailOf(video);
    await s.damage({ ...video.thumbnail, key: first.key }, null);
    await s.query(sql`delete from media_checks`);
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ remade: 1 });
    expect(await thumbnailOf(video)).toEqual(first);
    expect(await fileOf(first.key)).not.toBeNull();
  });

  it('is made anew on the day after its original came back', async () => {
    const video = await withDamagedThumbnail();
    await s.damage(video, null);
    await s.image(a);
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ remade: 0, damaged: 2 });
    await s.putBack(video);
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ remade: 1, damaged: 0 });
    expect((await thumbnailOf(video)).damaged).toBe(false);
  });

  it('stays marked while its video is cleared', async () => {
    const video = await withDamagedThumbnail({
      original_purged_at: sql`now()`,
      original_removed_at: sql`now()`,
    });
    await s.deps.store.delete(video.key);
    await s.image(a);
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ remade: 0, damaged: 1 });
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
  });

  it('stays as it is while publishing is paused, and is made anew after that', async () => {
    const video = await withDamagedThumbnail();
    const { detail } = await s.paused(() => s.look());
    expect(JSON.parse(detail)).toMatchObject({ remade: 0, damaged: 1 });
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
    expect(await s.deps.store.has(video.thumbnail.key)).toBe(true);
    expect(JSON.parse((await s.look()).detail)).toMatchObject({ remade: 1 });
  });

  it('stays as it is when the pause begins while its video is read', async () => {
    const video = await withDamagedThumbnail();
    const before = await storedFiles();
    const { workingCopy } = s.deps.staging;
    const staging = {
      ...s.deps.staging,
      workingCopy: async (...given: Parameters<typeof workingCopy>) => {
        await s.query(sql`
          update instance_state set publishing_paused = true, paused_reason = 'operator'`);
        return await workingCopy(...given);
      },
    };
    await s.look({ staging });
    await s.paused(async () => undefined);
    expect(await s.lastRead()).toEqual(video.bytes);
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
    expect(await s.deps.store.has(video.thumbnail.key)).toBe(true);
    expect(await storedFiles()).toEqual(before);
  });

  it('closes the file of its video when the copy fails before it is read', async () => {
    await withDamagedThumbnail();
    const opened: Readable[] = [];
    const store: MediaStore = {
      ...s.deps.store,
      async open(...given) {
        const file = await s.deps.store.open(...given);
        if (file?.stream instanceof Readable) opened.push(file.stream);
        return file;
      },
    };
    const staging = {
      ...s.deps.staging,
      workingCopy: () => Promise.reject(new Error('read-only')),
    };
    expect((await s.look({ store, staging })).failed).toBe(true);
    expect(opened.length).toBeGreaterThan(0);
    expect(opened.every((stream) => stream.destroyed)).toBe(true);
  });

  it('stays marked when the video tool fails, which counts as a failed run', async () => {
    const video = await withDamagedThumbnail();
    const result = await s.look({ tools: { ffmpeg: '/nowhere/ffmpeg' } });
    expect(result.failed).toBe(true);
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
    expect(await incoming()).toEqual([]);
  });

  it('says so when there is no room for the copy that the video tool reads', async () => {
    await withDamagedThumbnail();
    const full = Object.assign(new Error('no space left on device'), { code: 'ENOSPC' });
    const staging = { ...s.deps.staging, workingCopy: () => Promise.reject(full) };
    const result = await s.look({ staging });
    expect(result.failed).toBe(true);
    expect(result.detail).toContain('too little free disk space for a temporary file');
  });

  it('leaves 1 GiB of the disk free beside that copy', async () => {
    const video = await withDamagedThumbnail();
    const having = (bytes: number) => ({
      staging: { ...s.deps.staging, freeBytes: async () => bytes },
    });
    const enough = 1024 ** 3 + video.bytes.byteLength;
    const short = await s.look(having(enough - 1));
    expect(short.failed).toBe(true);
    expect(short.detail).toContain('too little free disk space for a temporary file');
    expect(await incoming()).toEqual([]);
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
    expect(JSON.parse((await s.look(having(enough))).detail)).toMatchObject({ remade: 1 });
  });

  it('is cleaned up with its video like the first one', async () => {
    const video = await withDamagedThumbnail();
    await s.look();
    const { key } = await thumbnailOf(video);
    await deletedLongAgo(video);
    await collectMedia(s.fx.db, s.deps);
    expect(await s.deps.store.has(key)).toBe(false);
    expect(await s.deps.store.has(video.key)).toBe(false);
  });
});

describe('at the same time as', () => {
  it('the library’s clean-up, the new file goes with the video', async () => {
    const video = await withDamagedThumbnail();
    await deletedLongAgo(video);
    const next = 'ab'.repeat(32);
    await putBytes(s.deps.store, next, Buffer.from('the new picture'));
    await whileHeld(
      s.owner,
      async (trx) => {
        await advisoryLock(`media_key:${video.thumbnail.key}`)(trx);
        await sql`update media_renditions set storage_key = ${next} where media_asset_id = ${video.id}`.execute(
          trx,
        );
      },
      () => collectMedia(s.fx.db, s.deps),
    );
    expect(await s.deps.store.has(next)).toBe(false);
  });

  it('the final delete of its workspace, no file is left behind', async () => {
    const video = await withDamagedThumbnail();
    await s.mark('media_renditions', video.thumbnail);
    const before = await storedFiles();
    await whileHeld(
      s.owner,
      (trx) => closeHoursAgo(trx, a.workspaceId, 169),
      () => s.look(),
    );
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
    expect(await storedFiles()).toEqual(before);
    await s.closed(a, null);
  });

  it('whoever holds the key of the old file, the row and the file change only after that', async () => {
    const video = await withDamagedThumbnail();
    await s.mark('media_renditions', video.thumbnail);
    await whileHeld(
      s.owner,
      advisoryLock(`media_key:${video.thumbnail.key}`),
      () => s.look(),
      async () => {
        expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: true });
        expect(await s.deps.store.has(video.thumbnail.key)).toBe(true);
      },
    );
    expect((await thumbnailOf(video)).damaged).toBe(false);
  });

  it('another way back of the old file, that one stays', async () => {
    const video = await withDamagedThumbnail();
    const { store } = s.deps;
    let back = false;
    // The file is back once the original is read for the new picture.
    const check: MediaStore['check'] = async (key, ...rest) => {
      if (key === video.key && !back) {
        back = true;
        await s.putBack(video.thumbnail);
        await s.query(
          sql`update media_renditions set damaged_at = null where media_asset_id = ${video.id}`,
        );
      }
      return await store.check(key, ...rest);
    };
    await s.mark('media_renditions', video.thumbnail);
    await s.query(
      sql`insert into media_checks (workspace_id, checked_at) values (${a.workspaceId}, now())`,
    );
    await s.look({ store: { ...store, check } });
    expect(await thumbnailOf(video)).toMatchObject({ key: video.thumbnail.key, damaged: false });
    expect(back).toBe(true);
    expect(await fileOf(video.thumbnail.key)).toEqual(video.thumbnail.bytes);
  });
});
