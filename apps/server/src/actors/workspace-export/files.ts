import { constants } from 'node:fs';
import { type FileHandle, mkdir, open, readdir, rename, rm, statfs } from 'node:fs/promises';
import { join } from 'node:path';

const DIR_MODE = 0o700;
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
  partPath(exportId: string, runId: string): string;
  finish(exportId: string, runId: string): Promise<void>;
  open(exportId: string): Promise<OpenedZip | null>;
  list(): Promise<ExportFile[]>;
  remove(file: Pick<ExportFile, 'exportId' | 'runId'>): Promise<void>;
}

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

function webStream(handle: FileHandle): ReadableStream<Uint8Array> {
  const file = handle.createReadStream();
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

export function exportFilesIn(dataDir: string): ExportFiles {
  const dir = join(dataDir, 'exports');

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
    async freeBytes() {
      const { bavail, bsize } = await statfs(dir);
      return bavail * bsize;
    },
    partPath: pathOf,
    async finish(exportId, runId) {
      await rename(pathOf(exportId, runId), pathOf(exportId, null));
    },
    async open(exportId) {
      const path = pathOf(exportId, null);
      const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW).catch(
        (error: unknown) => {
          if (isErrno(error, 'ENOENT')) return null;
          throw error;
        },
      );
      if (handle === null) return null;
      try {
        const { size } = await handle.stat();
        return {
          bytes: size,
          stream: () => webStream(handle),
          close: () => handle.close(),
        };
      } catch (error) {
        await handle.close();
        throw error;
      }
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
