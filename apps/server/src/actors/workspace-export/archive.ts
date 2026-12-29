import { createWriteStream } from 'node:fs';
import type { Readable } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';
import { ZipFile } from 'yazl';

const FILE_MODE = 0o600;

export interface EntryOptions {
  readonly compress: boolean;
  readonly size?: number;
}

export interface Archive {
  add(name: string, source: Readable, options: EntryOptions): Promise<void>;
  finish(): Promise<number>;
  abandon(): Promise<void>;
}

// yazl reports neither a failed source nor a failed output, so both are watched here.
export function createArchive(path: string, signal: AbortSignal): Archive {
  const zip = new ZipFile();
  const output = zip.outputStream as Readable;
  const file = createWriteStream(path, { flags: 'wx', mode: FILE_MODE, flush: true });
  const written = pipeline(output, file, { signal });
  written.catch(() => {});
  zip.on('error', (error: Error) => output.destroy(error));
  const stopped = written.then(() => {
    throw new Error('the archive closed before its last entry');
  });
  stopped.catch(() => {});

  return {
    async add(name, source, options) {
      zip.addReadStream(source, name, options);
      try {
        await Promise.race([finished(source), stopped]);
      } catch (error) {
        source.destroy();
        throw error;
      }
    },
    async finish() {
      zip.end();
      await written;
      return file.bytesWritten;
    },
    async abandon() {
      output.destroy();
      await written.catch(() => {});
    },
  };
}
