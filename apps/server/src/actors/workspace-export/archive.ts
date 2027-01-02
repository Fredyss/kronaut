import { addAbortSignal, type Readable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { ZipFile } from 'yazl';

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
export function createArchive(
  write: (zip: AsyncIterable<Uint8Array>) => Promise<number>,
  signal: AbortSignal,
): Archive {
  const zip = new ZipFile();
  const output = addAbortSignal(signal, zip.outputStream as Readable);
  // An abort that comes before `write` reads the output would have no listener.
  output.on('error', () => {});
  const written = write(output);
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
      return await written;
    },
    async abandon() {
      output.destroy();
      await written.catch(() => {});
    },
  };
}
