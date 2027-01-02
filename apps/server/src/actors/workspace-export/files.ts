import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { freeBytes, openObject, SealedFileError, type Sealing, writeSealed } from '@kronaut/media';
import { exportsDirIn } from '../../base/config/exports-dir.ts';

const DIR_MODE = 0o700;
const FILE_MODE = 0o600;
const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const ID = new RegExp(`^${UUID}$`);
const ZIP = new RegExp(`^(${UUID})\\.zip$`);
const PART = new RegExp(`^(${UUID})\\.(${UUID})\\.part$`);

export interface ExportFile {
  readonly name: string;
  readonly exportId: string;
  readonly runId: string | null;
}

export interface OpenedZip {
  readonly bytes: number;
  stream(): ReadableStream<Uint8Array>;
  close(): Promise<void>;
}

export interface ExportFiles {
  prepare(): Promise<void>;
  freeBytes(): Promise<number>;
  // Gives the size of the zip. The file itself is sealed (ADR-0124).
  write(exportId: string, runId: string, zip: AsyncIterable<Uint8Array>): Promise<number>;
  finish(exportId: string, runId: string): Promise<void>;
  open(exportId: string): Promise<OpenedZip | null>;
  list(): Promise<ExportFile[]>;
  remove(file: Pick<ExportFile, 'exportId' | 'runId'>): Promise<void>;
}

const nameOf = (exportId: string): string => `export:${exportId}`;

function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === code;
}

function parsed(name: string): ExportFile[] {
  const zip = ZIP.exec(name);
  if (zip?.[1] !== undefined) return [{ name, exportId: zip[1], runId: null }];
  const part = PART.exec(name);
  if (part?.[1] === undefined || part[2] === undefined) return [];
  return [{ name, exportId: part[1], runId: part[2] }];
}

function webStream(file: Readable): ReadableStream<Uint8Array> {
  const chunks: AsyncIterator<Buffer> = file[Symbol.asyncIterator]();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await chunks.next();
      if (next.done === true) controller.close();
      else controller.enqueue(new Uint8Array(next.value));
    },
    // An iterator that never started leaves the file open on return(), so the stream itself ends here.
    cancel() {
      file.destroy();
    },
  });
}

export function exportFilesIn(dataDir: string, sealing: Sealing): ExportFiles {
  const dir = exportsDirIn(dataDir);

  const pathOf = (exportId: string, runId: string | null): string => {
    if (!ID.test(exportId) || (runId !== null && !ID.test(runId))) {
      throw new TypeError('invalid export id');
    }
    return join(dir, runId === null ? `${exportId}.zip` : `${exportId}.${runId}.part`);
  };

  return {
    async prepare() {
      await mkdir(dir, { recursive: true, mode: DIR_MODE });
    },
    freeBytes: () => freeBytes(dir),
    async write(exportId, runId, zip) {
      const file = { keys: sealing.keys, name: nameOf(exportId), mode: FILE_MODE };
      const { bytes } = await writeSealed(pathOf(exportId, runId), file, zip);
      return bytes;
    },
    async finish(exportId, runId) {
      await rename(pathOf(exportId, runId), pathOf(exportId, null));
    },
    async open(exportId) {
      const file = { ...sealing, name: nameOf(exportId) };
      // One that doesn't open is as good as gone, and a person can ask for a new one.
      const opened = await openObject(pathOf(exportId, null), file).catch((error: unknown) => {
        if (error instanceof SealedFileError) return null;
        throw error;
      });
      if (opened === null) return null;
      const stream = opened.stream as Readable;
      return {
        bytes: opened.size,
        stream: () => webStream(stream),
        close: async () => void stream.destroy(),
      };
    },
    async list() {
      try {
        return (await readdir(dir)).flatMap(parsed);
      } catch (error) {
        if (isErrno(error, 'ENOENT')) return [];
        throw error;
      }
    },
    async remove({ exportId, runId }) {
      await rm(pathOf(exportId, runId), { force: true });
    },
  };
}
