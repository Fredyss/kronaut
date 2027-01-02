import { createHash } from 'node:crypto';
import { rename } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { assertRoom } from './disk-room.ts';
import { MediaHashError } from './media-hash-error.ts';
import { type OpenedMedia, openObject, type Sealing, sealed } from './object-file.ts';
import type { Places } from './places.ts';
import { SealedFileError } from './sealed/part.ts';
import { lstatOrNull } from './stat-or-null.ts';
import { LENT_PREFIX, linkNew, writeBeside } from './write-beside.ts';

type Wrong = { readonly state: 'damaged' } | { readonly state: 'away'; readonly cause: unknown };

// Under the newest key or an older one, or not encrypted at all.
export type FileForm = 'newest' | 'older' | 'plain';

// Good means the right bytes.
export type FileCheck = { readonly state: 'good'; readonly form: FileForm } | Wrong;

// Left: whoever was asked said no, or the file went away meanwhile.
export type Renewal =
  { readonly state: 'good'; readonly renewed: boolean } | { readonly state: 'left' } | Wrong;

export interface Renewing {
  readonly signal?: AbortSignal | undefined;
  // Asked once the new file is ready, for a caller with a lock to take first. `replace` says false when no file is
  // there any more, so one that was removed never comes back.
  readonly place?: (replace: () => Promise<boolean>) => Promise<boolean>;
}

export interface StoredObject extends Sealing {
  readonly path: string;
  readonly name: string;
}

type Look = { readonly state: 'good'; readonly version: number | null } | Wrong;

export const missing = () => new Error('media object is missing');

const wrong = (cause: unknown): Wrong =>
  cause instanceof SealedFileError ? { state: 'damaged' } : { state: 'away', cause };

const close = ({ stream }: OpenedMedia): void => {
  if (stream instanceof Readable) stream.destroy();
};

// Also a plain file that nobody may be served any more.
async function openAny({ path, ...object }: StoredObject): Promise<OpenedMedia> {
  const opened = await openObject(path, { ...object, allowsPlain: async () => true });
  if (opened === null) throw missing();
  return opened;
}

export async function lookAt(
  object: StoredObject,
  sha256: Uint8Array,
  signal?: AbortSignal,
): Promise<Look> {
  const hash = createHash('sha256');
  try {
    const { stream, version } = await openAny(object);
    for await (const chunk of stream) {
      signal?.throwIfAborted();
      hash.update(chunk);
    }
    return hash.digest().equals(sha256) ? { state: 'good', version } : { state: 'damaged' };
  } catch (cause) {
    signal?.throwIfAborted();
    return wrong(cause);
  }
}

// A process that is still on an older key leaves the files of a newer one as they are.
export function formOf({ keys }: Sealing, version: number | null): FileForm {
  if (version === null) return 'plain';
  return version >= keys.newest.version ? 'newest' : 'older';
}

// Leaves a good file as it is, unless it is plain or under an older key.
export async function placeChecked(
  tmpPath: string,
  object: StoredObject,
  { sha256, expected }: { readonly sha256: Buffer; readonly expected: Uint8Array },
): Promise<void> {
  if (!sha256.equals(expected)) throw new MediaHashError();
  if (await linkNew(tmpPath, object.path)) return;
  const found = await lookAt(object, expected);
  if (found.state !== 'good' || formOf(object, found.version) !== 'newest') {
    await rename(tmpPath, object.path);
  }
}

class SourceError extends Error {}

async function* until(
  stream: AsyncIterable<Uint8Array>,
  signal: AbortSignal | undefined,
): AsyncGenerator<Uint8Array> {
  for await (const chunk of stream) {
    signal?.throwIfAborted();
    yield chunk;
  }
}

async function* readable(
  stream: AsyncIterable<Uint8Array>,
  signal?: AbortSignal,
): AsyncGenerator<Uint8Array> {
  try {
    yield* until(stream, signal);
  } catch (cause) {
    signal?.throwIfAborted();
    throw new SourceError('the old file broke off', { cause });
  }
}

async function replaceWith(tmpPath: string, { path }: StoredObject): Promise<boolean> {
  if ((await lstatOrNull(path)) === null) return false;
  await rename(tmpPath, path);
  return true;
}

// Writes a good file anew under the newest key. The old one stays until the new one was read again.
async function writeAnew(
  tmpDir: string,
  {
    object,
    opened,
    sha256,
  }: {
    readonly object: StoredObject;
    readonly opened: OpenedMedia;
    readonly sha256: Uint8Array;
  },
  { signal, place = (replace) => replace() }: Renewing,
): Promise<Renewal> {
  await assertRoom(tmpDir, opened.size);
  const source = readable(opened.stream as AsyncIterable<Uint8Array>, signal);
  const { pieces, result } = sealed(object, source);
  let outcome: Renewal = { state: 'damaged' };
  await writeBeside(tmpDir, pieces, async (tmpPath) => {
    if (!result().sha256.equals(sha256)) return;
    const written = await lookAt({ ...object, path: tmpPath }, sha256, signal);
    if (written.state !== 'good') throw new Error('the encrypted file was not written well');
    const placed = await place(() => replaceWith(tmpPath, object));
    outcome = placed ? { state: 'good', renewed: true } : { state: 'left' };
  });
  return outcome;
}

export async function renewObject(
  tmpDir: string,
  { object, sha256 }: { readonly object: StoredObject; readonly sha256: Uint8Array },
  renewing: Renewing,
): Promise<Renewal> {
  let opened: OpenedMedia;
  try {
    opened = await openAny(object);
  } catch (cause) {
    return wrong(cause);
  }
  try {
    if (formOf(object, opened.version) === 'newest') return { state: 'good', renewed: false };
    return await writeAnew(tmpDir, { object, opened, sha256 }, renewing);
  } catch (error) {
    if (error instanceof SourceError) return wrong(error.cause);
    throw error;
  } finally {
    close(opened);
  }
}

interface Lending {
  readonly places: Places;
  readonly opened: OpenedMedia;
  readonly signal: AbortSignal | undefined;
}

// A plain copy of an encrypted file, which is only there while `use` runs.
export async function lendCopy<T>(
  { places, opened, signal }: Lending,
  use: (path: string) => Promise<T>,
): Promise<T> {
  try {
    signal?.throwIfAborted();
    await places.makeTmp();
    await assertRoom(places.tmpDir, opened.size);
    const chunks = until(opened.stream as AsyncIterable<Uint8Array>, signal);
    return await writeBeside(places.tmpDir, chunks, use, { prefix: LENT_PREFIX });
  } finally {
    close(opened);
  }
}
