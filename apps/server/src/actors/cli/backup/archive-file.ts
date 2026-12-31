import { once } from 'node:events';
import type { FileHandle } from 'node:fs/promises';
import { link, lstat, mkdtemp, open, rm, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { Encrypter } from 'age-encryption';
import tar from 'tar-stream';
import { CommandError } from '../errors.ts';
import { sealInto } from './seal.ts';

const ENTRY_MODE = 0o600;

type Pack = ReturnType<typeof tar.pack>;

export type AddEntry = (
  name: string,
  size: number,
  source: AsyncIterable<Uint8Array | string>,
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

function entryAdder(pack: Pack, mtime: Date): AddEntry {
  return async (name, size, source) => {
    let sink: ReturnType<Pack['entry']> | undefined;
    const done = new Promise<void>((resolveEntry, reject) => {
      sink = pack.entry({ name, size, mode: ENTRY_MODE, mtime, type: 'file' }, (error) =>
        error ? reject(error) : resolveEntry(),
      );
    });
    if (sink === undefined) throw new Error('tar entry was not created');
    // Destroying the pack makes both emit an error, which would end the process; the caller gets the real one.
    sink.on('error', () => undefined);
    done.catch(() => undefined);
    for await (const chunk of source) {
      if (!sink.write(chunk)) await once(sink, 'drain');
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
  const fail = (error: unknown): never => {
    pack.destroy(error as Error);
    throw error;
  };
  const [result] = await Promise.all([produced.catch(fail), written.catch(fail)]);
  return result;
}

// The archive gets its name only once `write` has finished, so a named archive is always a whole one.
export async function createArchiveFile<T>(
  out: string,
  prepare: () => Promise<void>,
  write: (archive: OpenArchive) => Promise<T>,
): Promise<{ path: string; result: T }> {
  const target = resolve(out);
  const partial = `${target}.partial`;
  await refuseExisting(target);
  await prepare();
  const handle = await openPartial(partial);
  const workDir = await mkdtemp(join(dirname(target), '.kronaut-export-'));
  let finished = false;
  try {
    const result = await write({ handle, workDir });
    try {
      await link(partial, target);
    } catch (error) {
      if (isErrno(error, 'EEXIST')) throw new CommandError((m) => m.output_exists({}));
      throw error;
    }
    finished = true;
    await unlink(partial);
    return { path: target, result };
  } finally {
    await handle.close().catch(() => undefined);
    await rm(workDir, { recursive: true, force: true });
    if (!finished) await rm(partial, { force: true });
  }
}
