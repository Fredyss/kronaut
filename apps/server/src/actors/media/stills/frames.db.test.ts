import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createLocalStore, type MediaStore, readObject } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import pino from 'pino';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RequestContext } from '../../../base/http/request.ts';
import { doc } from '../../../flow/posts/testing.ts';
import { addVideo, makeClip } from '../testing/clip.ts';
import { asUser, type MediaDb, startMediaDb, uuidOf } from '../testing/db.ts';
import { keyOf, type StillsDeps, takePictures } from './frames.ts';

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const A_PICTURE = 'a picture';
const UNREADABLE = Object.assign(new Error('input/output error'), { code: 'EIO' });

let database: TestDatabase;
let media: MediaDb;
let file: Buffer;

beforeAll(async () => {
  if (!hasFfmpeg) return;
  database = await startTestDatabase();
  media = await startMediaDb(database, 'frames');
  file = await makeClip();
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await media?.stop();
  await database?.stop();
});

const video = async () => uuidOf({ id: await addVideo(media, file) });

async function take(
  moments: readonly { videoId: string; atMs: number }[],
  deps: Partial<StillsDeps> = {},
) {
  const { workspaceId } = media.a;
  const ctx = {
    logger: pino({ level: 'silent' }),
    tenant: (fn: Parameters<RequestContext['tenant']>[0]) =>
      media.db.withTenant(workspaceId, asUser(media.a), fn),
  };
  const taken = await takePictures(
    { db: media.db, store: media.store, ...deps },
    ctx as unknown as RequestContext,
    { workspaceId, moments },
  );
  return moments.map((moment) => {
    const one = taken.get(keyOf(moment));
    return typeof one === 'object' ? A_PICTURE : one;
  });
}

const times = (videoId: string, count: number) =>
  Array.from({ length: count }, (_, index) => ({ videoId, atMs: index * 300 }));

function storeWith(withFile: MediaStore['withFile']): MediaStore {
  return { ...media.store, withFile };
}

const isOver = (signal?: AbortSignal) => vi.waitFor(() => expect(signal?.aborted).toBe(true));

const aroundTheGap = (videoId: string) => [300, 1500, 2100].map((atMs) => ({ videoId, atMs }));
const ALL_BUT_THE_GAP = [A_PICTURE, 'moment_unreadable', A_PICTURE];

async function withAGap() {
  const ffmpeg = join(media.root, 'picky-ffmpeg');
  const script = '#!/bin/sh\ncase "$*" in *1.500*|*sseof*) exit 1;; esac\nexec ffmpeg "$@"\n';
  await writeFile(ffmpeg, script, { mode: 0o755 });
  return { tools: { ffmpeg } };
}

describe.skipIf(!hasFfmpeg)('taking pictures out of videos', () => {
  it('makes one copy of each video, however many moments of it are asked for', async () => {
    const [one, other] = [await video(), await video()];
    const lent = vi.spyOn(media.store, 'withFile');
    const moments = [...times(one, 6), ...times(other, 4)];
    const pictures = await take([...moments, { videoId: one, atMs: 0 }]);
    expect(pictures).toEqual(Array.from({ length: 11 }, () => A_PICTURE));
    expect(lent).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['', false, 1],
    [', and reads a marked file no second time', true, 2],
  ])('names one moment that has no picture, and takes the others%s', async (_, marked, looks) => {
    const clip = await video();
    if (marked) await mark(clip);
    const check = vi.spyOn(media.store, 'check');
    expect(await take(aroundTheGap(clip), await withAGap())).toEqual(ALL_BUT_THE_GAP);
    expect(check).toHaveBeenCalledTimes(looks);
  });

  it('keeps those answers when the time ends during the look at the file', async () => {
    const clip = await video();
    const time = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(time.signal);
    const check = vi.spyOn(media.store, 'check').mockImplementation(async (_key, _hash, signal) => {
      time.abort(new Error('time is over'));
      signal?.throwIfAborted();
      return { state: 'damaged' };
    });
    expect(await take(aroundTheGap(clip), await withAGap())).toEqual(ALL_BUT_THE_GAP);
    expect(check).toHaveBeenCalledOnce();
  });

  it('counts the copying in the time for all moments, and stops it there', async () => {
    const clip = await video();
    const store = storeWith(async (_key, _use, signal) => {
      await isOver(signal);
      throw signal?.reason;
    });
    expect(await take(times(clip, 2), { store, allMs: 50 })).toEqual([
      'moment_too_slow',
      'moment_too_slow',
    ]);
  });

  it('asks for no tool once that time is over', async () => {
    const clip = await video();
    const ffmpeg = vi.fn(() => 'ffmpeg');
    const tools = {
      get ffmpeg() {
        return ffmpeg();
      },
    };
    const store = storeWith(async (_key, use, signal) => {
      await isOver(signal);
      return await use('/nonexistent');
    });
    expect(await take(times(clip, 2), { store, tools, allMs: 50 })).toEqual([
      'moment_too_slow',
      'moment_too_slow',
    ]);
    expect(ffmpeg).not.toHaveBeenCalled();
  });

  it('counts the look at a marked file in that time too', async () => {
    const clip = await video();
    await mark(clip);
    const check = vi.spyOn(media.store, 'check').mockImplementation(async (_key, _hash, signal) => {
      await isOver(signal);
      signal?.throwIfAborted();
      return { state: 'damaged' };
    });
    expect(await take(times(clip, 1), { allMs: 50 })).toEqual(['moment_too_slow']);
    expect(check).toHaveBeenCalledOnce();
  });

  it('names a file that is there but cannot be read, and marks the video', async () => {
    const clip = await video();
    vi.spyOn(media.store, 'withFile').mockRejectedValue(UNREADABLE);
    vi.spyOn(media.store, 'check').mockResolvedValue({ state: 'away', cause: UNREADABLE });
    expect(await take(times(clip, 2))).toEqual(['media_damaged', 'media_damaged']);
    expect(await isMarked(clip)).toBe(true);
  });

  it('tries once more when the file can be read after all', async () => {
    const clip = await video();
    vi.spyOn(media.store, 'withFile').mockRejectedValueOnce(UNREADABLE);
    expect(await take(times(clip, 1))).toEqual([A_PICTURE]);
  });

  it('passes on what goes wrong with a good file both times, also once the time is over', async () => {
    const clip = await video();
    const time = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(time.signal);
    const lent = vi.fn(async () => {
      if (lent.mock.calls.length === 2) time.abort(new Error('time is over'));
      throw UNREADABLE;
    });
    await expect(take(times(clip, 1), { store: storeWith(lent) })).rejects.toBe(UNREADABLE);
    expect(lent).toHaveBeenCalledTimes(2);
  });

  it('refuses the draft with a name for it when the disk has no room', async () => {
    const mediaId = await addVideo(media, file);
    const full = Object.assign(new Error('no space left on device'), { code: 'ENOSPC' });
    vi.spyOn(media.store, 'withFile').mockRejectedValue(full);
    const check = vi.spyOn(media.store, 'check');
    const items = [{ doc: doc('Walk'), media: [{ mediaId, cover: { atMs: 900 } }] }];
    const answer = await media.call(media.a, 'POST', 'posts', {
      body: { items },
      key: randomUUID(),
    });
    expect(answer.status).toBe(422);
    expect(await answer.json()).toMatchObject({
      error: {
        code: 'unprocessable',
        details: [{ path: 'body.items.0.media.0.cover.atMs', code: 'moment_no_room' }],
      },
    });
    expect(check).not.toHaveBeenCalled();
  });

  it.each([
    ['without a mark', false],
    ['with a mark', true],
  ])('takes a picture at once from a good file put back plain, %s', async (_name, marked) => {
    const clip = await video();
    const { key, plain } = await plainOf(clip);
    await writeFile(join(media.root, key.slice(0, 2), key), plain);
    if (marked) await mark(clip);
    const store = createLocalStore(media.root, { ...TEST_SEALING, allowsPlain: async () => false });
    await expect(store.open(key)).rejects.toThrow('the media file is not encrypted');
    expect(await take(times(clip, 1), { store })).toEqual([A_PICTURE]);
    expect(await store.formAt(key)).toBe('newest');
  });
});

function mark(id: string) {
  return media.db.withTenant(media.a.workspaceId, asUser(media.a), (trx) =>
    trx
      .updateTable('media_assets')
      .set({ damaged_at: new Date() })
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
}

async function isMarked(id: string) {
  const { damaged_at } = await media.db.withTenant(media.a.workspaceId, asUser(media.a), (trx) =>
    trx
      .selectFrom('media_assets')
      .select('damaged_at')
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  return damaged_at !== null;
}

async function plainOf(id: string) {
  const row = await media.db.withTenant(media.a.workspaceId, asUser(media.a), (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', 'sha256', 'bytes'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  const { storage_key: key, sha256, bytes } = row;
  if (sha256 === null) throw new Error('the video has no hash');
  return { key, plain: await readObject(media.store, key, { sha256, bytes: Number(bytes) }) };
}
