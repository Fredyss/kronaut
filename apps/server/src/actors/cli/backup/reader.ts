import type { Stats } from 'node:fs';
import { type FileHandle, open, readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { Decrypter } from 'age-encryption';
import tar from 'tar-stream';
import { CommandError } from '../errors.ts';
import { type ArchiveEntry, classifyEntry, entryOrder } from './archive.ts';
import { describeError } from './schedule.ts';

export type Entry = Readable & { header: tar.Header };
type Visit = (entry: ArchiveEntry, stream: Entry) => Promise<void>;

export async function loadIdentity(identityFile: string): Promise<Decrypter> {
  let text: string;
  try {
    text = await readFile(identityFile, 'utf8');
  } catch (error) {
    throw new CommandError((m) => `${m.identity_unreadable({})}: ${describeError(error)}`);
  }
  const decrypter = new Decrypter();
  let count = 0;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    try {
      decrypter.addIdentity(trimmed);
    } catch {
      throw new CommandError((m) => m.identity_invalid({}));
    }
    count += 1;
  }
  if (count === 0) throw new CommandError((m) => m.identity_empty({}));
  return decrypter;
}

async function drain(stream: Readable): Promise<void> {
  for await (const _chunk of stream) void _chunk;
}

// A full disk while an entry is written, for example, says nothing about the archive.
function isSystemError(error: unknown): boolean {
  return error instanceof Error && 'syscall' in error;
}

export async function walkArchive(
  archive: FileHandle,
  decrypter: Decrypter,
  visit: Visit,
): Promise<void> {
  let plaintext: WebReadableStream<Uint8Array>;
  try {
    plaintext = (await decrypter.decrypt(
      ReadableStream.from(
        archive.createReadStream({ start: 0, autoClose: false }) as AsyncIterable<Uint8Array>,
      ),
    )) as WebReadableStream<Uint8Array>;
  } catch {
    throw new CommandError((m) => m.archive_undecryptable({}));
  }
  const source = Readable.fromWeb(plaintext);
  const extract = tar.extract();
  source.on('error', (error) => extract.destroy(error));
  source.pipe(extract);
  const order = entryOrder();
  try {
    for await (const stream of extract as AsyncIterable<Entry>) {
      const entry = classifyEntry(stream.header);
      order.next(entry);
      await visit(entry, stream);
      await drain(stream);
    }
  } catch (error) {
    source.destroy();
    if (error instanceof CommandError || isSystemError(error)) throw error;
    throw new CommandError((m) => m.archive_corrupt({}));
  }
  order.finish();
}

export async function openArchive(file: string): Promise<{ archive: FileHandle; stats: Stats }> {
  let archive: FileHandle;
  try {
    archive = await open(file, 'r');
  } catch (error) {
    throw new CommandError((m) => `${m.archive_unopenable({})}: ${describeError(error)}`);
  }
  const stats = await archive.stat();
  if (!stats.isFile()) {
    await archive.close();
    throw new CommandError((m) => m.archive_not_file({}));
  }
  return { archive, stats };
}

export async function requireUnchanged(archive: FileHandle, before: Stats): Promise<void> {
  const after = await archive.stat();
  if (
    after.size !== before.size ||
    after.mtimeMs !== before.mtimeMs ||
    after.ctimeMs !== before.ctimeMs
  ) {
    throw new CommandError((m) => m.archive_changed({}));
  }
}
