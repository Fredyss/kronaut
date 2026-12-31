import type { FileHandle } from 'node:fs/promises';
import { link, lstat, mkdtemp, open } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { Encrypter } from 'age-encryption';
import type { Logger } from 'pino';
import tar from 'tar-stream';
import { CommandError } from '../errors.ts';
import { tryRemove } from './removal.ts';
import { sealInto } from './seal.ts';

const ENTRY_MODE = 0o600;

type Pack = ReturnType<typeof tar.pack>;
type Entry = ReturnType<Pack['entry']>;
type Header = Parameters<Pack['entry']>[0];

// `open` runs only once the archive takes the entry: after a failure nobody would close what was opened before.
export type AddEntry = (
  name: string,
  size: number,
  open: () => AsyncIterable<Uint8Array | string>,
) => Promise<void>;

export interface OpenArchive {
  readonly handle: FileHandle;
  readonly workDir: string;
}

export function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === code;
}

async function refuseExisting(path: string): Promise<void> {
  try {
    await lstat(path);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return;
    throw error;
  }
  throw new CommandError((m) => m.output_exists({}));
}

async function openPartial(path: string): Promise<FileHandle> {
  try {
    return await open(path, 'wx', 0o600);
  } catch (error) {
    if (isErrno(error, 'EEXIST')) {
      throw new CommandError((m) => m.partial_exists({}));
    }
    throw error;
  }
}

// Says only that the pack was taken down; the side that reads the pack fails with the reason.
class PackClosedError extends Error {}

// A pack that was taken down never drains, and waiting for it would hold the source open for good.
function backpressure(sink: Entry, done: Promise<void>): () => Promise<void> {
  let isOver = false;
  let wake = (): void => undefined;
  sink.on('drain', () => wake());
  done.catch(() => {
    isOver = true;
    wake();
  });
  return async () => {
    if (!isOver) {
      await new Promise<void>((resolveWait) => {
        wake = resolveWait;
      });
    }
    if (isOver) await done;
  };
}

function openEntry(pack: Pack, header: Header, ended: (error?: Error | null) => void): Entry {
  try {
    return pack.entry(header, ended);
  } catch (error) {
    throw new PackClosedError(String(error));
  }
}

function entryAdder(pack: Pack, mtime: Date): AddEntry {
  return async (name, size, openSource) => {
    const { promise: done, resolve: end, reject } = Promise.withResolvers<void>();
    const header = { name, size, mode: ENTRY_MODE, mtime, type: 'file' } as const;
    const sink = openEntry(pack, header, (error) =>
      error ? reject(new PackClosedError(error.message)) : end(),
    );
    // Taking the pack down makes both fail, which would end the process when nobody listens.
    sink.on('error', () => undefined);
    const drained = backpressure(sink, done);
    for await (const chunk of openSource()) {
      if (!sink.write(chunk)) await drained();
    }
    sink.end(undefined);
    await done;
  };
}

export async function writeSealedTar<T>(
  handle: FileHandle,
  encrypter: Encrypter,
  mtime: Date,
  fill: (add: AddEntry) => Promise<T>,
): Promise<T> {
  const pack = tar.pack();
  pack.on('error', () => undefined);
  const written = sealInto(handle, encrypter, pack as AsyncIterable<Uint8Array>);
  const produced = (async () => {
    const result = await fill(entryAdder(pack, mtime));
    pack.finalize();
    return result;
  })();
  const takeDown = (error: unknown) => {
    pack.destroy(error as Error);
  };
  produced.catch(takeDown);
  written.catch(takeDown);
  // Both sides have to end before the caller removes the files they read and write.
  const [filled, sealed] = await Promise.allSettled([produced, written]);
  if (filled.status === 'rejected' && !(filled.reason instanceof PackClosedError)) {
    throw filled.reason;
  }
  if (sealed.status === 'rejected') throw sealed.reason;
  if (filled.status === 'rejected') throw filled.reason;
  return filled.value;
}

// A network disk can report a failure for a link that is there, when it loses the answer and asks again.
async function isSameFile(one: string, other: string): Promise<boolean> {
  const [a, b] = await Promise.all([one, other].map((path) => lstat(path).catch(() => null)));
  return a != null && b != null && a.ino === b.ino && a.dev === b.dev;
}

// The archive gets its name only once `write` has finished, so a named archive is always a whole one.
export async function createArchiveFile<T>(
  out: string,
  prepare: () => Promise<void>,
  write: (archive: OpenArchive) => Promise<T>,
  logger: Logger,
): Promise<{ path: string; result: T }> {
  const target = resolve(out);
  const partial = `${target}.partial`;
  await refuseExisting(target);
  await prepare();
  const handle = await openPartial(partial);
  let workDir: string | undefined;
  try {
    workDir = await mkdtemp(join(dirname(target), '.kronaut-export-'));
    const result = await write({ handle, workDir });
    try {
      await link(partial, target);
    } catch (error) {
      if (await isSameFile(partial, target)) return { path: target, result };
      if (isErrno(error, 'EEXIST')) throw new CommandError((m) => m.output_exists({}));
      throw error;
    }
    return { path: target, result };
  } finally {
    await handle.close().catch(() => undefined);
    if (workDir !== undefined) await tryRemove(workDir, logger);
    await tryRemove(partial, logger);
  }
}
