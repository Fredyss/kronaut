import { randomBytes } from 'node:crypto';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { freeBytes } from './disk-room.ts';
import {
  type ObjectData,
  type OpenedObject,
  openObject,
  type Sealing,
  sealed,
  toChunks,
} from './object-file.ts';
import { removeFilesBefore } from './old-files.ts';
import { entriesOf } from './places.ts';
import { holdsPlainFile } from './plain-files.ts';
import { SealedFileError } from './sealed/part.ts';
import { isErrno, lstatOrNull } from './stat-or-null.ts';
import { writeNew } from './write-beside.ts';

export interface UploadPart {
  readonly key: string;
  readonly part: number;
}

// The parts of an upload, until its video is converted. They are sealed like every stored file (ADR-0124).
export interface Staging {
  freeBytes(): Promise<number>;
  // A part opens only as the part it was received as.
  receive(target: UploadPart, bytes: ObjectData): Promise<string>;
  place(tempPath: string, target: UploadPart): Promise<void>;
  // The size of each part that is there and whole, also of a plain one. It never asks the database, so a caller may hold
  // a transaction.
  parts(key: string): Promise<ReadonlyMap<number, number>>;
  // All parts one after another, as the file that was uploaded.
  joined(key: string): AsyncIterable<Uint8Array>;
  // A plain file for a video tool, which can't open a sealed one. `discard` removes it.
  workingCopy(bytes: ObjectData): Promise<string>;
  directory(key: string): string;
  list(): Promise<string[]>;
  // When the last part got here.
  arrivedAt(key: string): Promise<Date | null>;
  discard(tempPath: string): Promise<void>;
  remove(key: string): Promise<void>;
  sweepIncoming(before: Date): Promise<number>;
  // Whether a part from before the encryption still waits for its video to be converted.
  holdsPlain(): Promise<boolean>;
}

const DIR_MODE = 0o750;
const INCOMING = '.incoming';
const STAGING_KEY = /^[0-9a-f]{64}$/;
const PART_FILE = /^([1-9][0-9]*)\.part$/;

function directoryIn(root: string, key: string): string {
  if (!STAGING_KEY.test(key)) throw new TypeError('invalid staging key');
  return join(root, key);
}

const nameOf = ({ key, part }: UploadPart): string => `part:${key}:${part}`;

function pathOf(root: string, { key, part }: UploadPart): string {
  if (!Number.isSafeInteger(part) || part < 1) throw new TypeError('invalid part number');
  return join(directoryIn(root, key), `${part}.part`);
}

async function uploadsIn(root: string): Promise<string[]> {
  const entries = await entriesOf(root);
  return entries
    .filter((entry) => entry.isDirectory() && STAGING_KEY.test(entry.name))
    .map(({ name }) => name)
    .sort();
}

async function numbersIn(dir: string): Promise<number[]> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return [];
    throw error;
  }
  return entries
    .flatMap((entry) => PART_FILE.exec(entry)?.[1] ?? [])
    .map(Number)
    .sort((a, b) => a - b);
}

function damagedIsMissing(error: unknown): null {
  if (error instanceof SealedFileError) return null;
  throw error;
}

function reader(root: string, sealing: Sealing) {
  const open = async (
    target: UploadPart,
    allowsPlain = sealing.allowsPlain,
  ): Promise<OpenedObject | null> =>
    await openObject(pathOf(root, target), { ...sealing, allowsPlain, name: nameOf(target) });

  const parts = async (key: string): Promise<ReadonlyMap<number, number>> => {
    const sizes = new Map<number, number>();
    for (const part of await numbersIn(directoryIn(root, key))) {
      const opened = await open({ key, part }, async () => true).catch(damagedIsMissing);
      if (opened === null) continue;
      if (opened.stream instanceof Readable) opened.stream.destroy();
      sizes.set(part, opened.size);
    }
    return sizes;
  };

  async function* joined(key: string): AsyncGenerator<Uint8Array> {
    const numbers = await numbersIn(directoryIn(root, key));
    if (numbers.some((part, index) => part !== index + 1)) {
      throw new Error('the staged parts are not contiguous');
    }
    for (const part of numbers) {
      const opened = await open({ key, part });
      if (opened === null) throw new Error('a staged part is gone');
      yield* opened.stream as AsyncIterable<Buffer>;
    }
  }

  return { parts, joined };
}

export function createStaging(root: string, sealing: Sealing): Staging {
  const incoming = join(root, INCOMING);

  const assertIncoming = (tempPath: string): void => {
    if (dirname(tempPath) !== incoming) throw new TypeError('not a staging temp file');
  };

  const writeIncoming = async (name: string, bytes: AsyncIterable<Uint8Array>): Promise<string> => {
    await mkdir(incoming, { recursive: true, mode: DIR_MODE });
    const path = join(incoming, name);
    await writeNew(path, bytes);
    return path;
  };

  return {
    ...reader(root, sealing),
    async freeBytes() {
      await mkdir(incoming, { recursive: true, mode: DIR_MODE });
      return await freeBytes(incoming);
    },
    directory: (key) => directoryIn(root, key),
    async receive(target, bytes) {
      pathOf(root, target);
      const file = { keys: sealing.keys, name: nameOf(target) };
      return await writeIncoming(
        randomBytes(16).toString('hex'),
        sealed(file, toChunks(bytes)).pieces,
      );
    },
    workingCopy: (bytes) => writeIncoming(randomBytes(16).toString('hex'), toChunks(bytes)),
    async place(tempPath, target) {
      assertIncoming(tempPath);
      const path = pathOf(root, target);
      await mkdir(dirname(path), { recursive: true, mode: DIR_MODE });
      await rename(tempPath, path);
    },
    async discard(tempPath) {
      assertIncoming(tempPath);
      await rm(tempPath, { force: true });
    },
    list: () => uploadsIn(root),
    async arrivedAt(key) {
      return (await lstatOrNull(directoryIn(root, key)))?.ctime ?? null;
    },
    async remove(key) {
      await rm(directoryIn(root, key), { recursive: true, force: true });
    },
    sweepIncoming: (before) => removeFilesBefore(incoming, before),
    async holdsPlain() {
      for (const key of await uploadsIn(root)) {
        if (await holdsPlainFile(directoryIn(root, key), PART_FILE)) return true;
      }
      return false;
    },
  };
}
