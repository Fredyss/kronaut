import { Readable } from 'node:stream';
import type { Actor, Database } from '@kronaut/db';
import { type MediaStore, SPARE_BYTES, type VideoToolOptions } from '@kronaut/media';
import { lockKept } from '../../../base/workspaces/open.ts';
import {
  lockStorageKeys,
  removeIfUnreferenced,
} from '../../../records/original-availability/key-lock.ts';
import {
  type DamagedThumbnail,
  lockThumbnail,
  type Master,
  masterOf,
  replaceThumbnail,
} from '../../../records/original-availability/thumbnail.ts';
import type { Staging } from '../staging.ts';
import { type Poster, posterOf } from '../video/poster.ts';
import { isPaused } from './paused.ts';

export interface ThumbnailDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly staging: Staging;
  readonly tools?: VideoToolOptions;
}

const SYSTEM: Actor = { kind: 'system' };

export const NO_ROOM = 'too little free disk space for a temporary file';

export class NoRoom extends Error {
  constructor() {
    super(NO_ROOM);
    this.name = 'NoRoom';
  }
}

// The video tool needs a file of its own to read. Null when the original isn't what its row names: no picture is made
// from such a file, and its own look marks it.
async function copyOf(
  { store, staging }: ThumbnailDeps,
  { key, sha256, bytes }: Master,
  signal: AbortSignal,
): Promise<string | null> {
  if ((await staging.freeBytes()) < bytes + SPARE_BYTES) throw new NoRoom();
  if ((await store.check(key, sha256, signal)).state !== 'good') return null;
  const opened = await store.open(key);
  if (opened === null) return null;
  try {
    return await staging.receive(opened.stream);
  } finally {
    if (opened.stream instanceof Readable) opened.stream.destroy();
  }
}

async function draw(
  deps: ThumbnailDeps,
  { workspaceId, mediaId }: DamagedThumbnail,
  master: Master,
  signal: AbortSignal,
): Promise<Poster | null> {
  const path = await copyOf(deps, master, signal);
  if (path === null) return null;
  try {
    const { durationMs } = master;
    return await posterOf({ workspaceId, id: mediaId }, { path, durationMs }, deps.tools);
  } finally {
    await deps.staging.discard(path);
  }
}

// The new picture can have other bytes, so it gets a key of its own and the row changes with it. The locks go from the
// workspace over the storage keys to the rows, as everywhere.
async function place(
  { db, store }: ThumbnailDeps,
  thumbnail: DamagedThumbnail,
  poster: Poster,
): Promise<boolean> {
  const { workspaceId, key } = thumbnail;
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await lockKept(trx, workspaceId)) || (await isPaused(trx))) return false;
    await lockStorageKeys(trx, [key, poster.key]);
    if (!(await lockThumbnail(trx, thumbnail))) return false;
    const { picture, sha256 } = poster;
    await store.put(poster.key, picture, sha256);
    const made = { key: poster.key, sha256, bytes: picture.byteLength };
    await replaceThumbnail(trx, thumbnail, made);
    return true;
  });
}

// False when there is no good original to make it from, nothing to repair any more, or while publishing is paused,
// because the old file goes with it.
export async function remakeThumbnail(
  deps: ThumbnailDeps,
  thumbnail: DamagedThumbnail,
  signal: AbortSignal,
): Promise<boolean> {
  const { db, store } = deps;
  const { workspaceId, key } = thumbnail;
  const master = await db.withTenant(workspaceId, SYSTEM, async (trx) =>
    (await isPaused(trx)) ? null : await masterOf(trx, thumbnail),
  );
  if (master === null) return false;
  const poster = await draw(deps, thumbnail, master, signal);
  if (poster === null) return false;
  try {
    return await place(deps, thumbnail, poster);
  } finally {
    for (const one of new Set([key, poster.key])) {
      await removeIfUnreferenced(db, store, workspaceId, one);
    }
  }
}
