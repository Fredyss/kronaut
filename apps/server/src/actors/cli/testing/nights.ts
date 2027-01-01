import { createHash, randomUUID } from 'node:crypto';
import type { ReadStream } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalStore, type StoredFiles, storedFilesIn } from '@kronaut/media';
import { putBytes, TEST_SEALING } from '@kronaut/media/testing';
import { Decrypter, generateIdentity, identityToRecipient } from 'age-encryption';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { onTestFinished } from 'vitest';
import type { MediaCounts } from '../backup/manifest.ts';
import { openCopy, stageCopies } from '../backup/media-copies.ts';
import type { MediaCopy } from '../backup/media-list.ts';
import { copyChangedMedia } from '../backup/nightly.ts';
import { backupEncrypter } from '../backup/seal.ts';

const START = Temporal.Instant.from('2026-10-20T03:30:00Z');
export const KEY = `${'ab'.repeat(32)}.jpg`;

export type Last = ReadonlyMap<string, MediaCopy>;

interface Night {
  readonly to?: string;
  readonly room?: boolean | 'for what can’t wait';
  // The versions of the media key that the database names.
  readonly versions?: readonly number[];
  readonly beforeCopying?: () => Promise<void>;
  readonly lastRunDay?: number;
  readonly publish?: boolean;
  readonly isDatabaseGone?: boolean;
}

export async function flipLastByte(path: string): Promise<void> {
  const sealed = await readFile(path);
  sealed[sealed.length - 1] = (sealed.at(-1) ?? 0) ^ 1;
  await writeFile(path, sealed);
}

export function only(copies: Last, key = KEY): MediaCopy {
  const copy = copies.get(key);
  if (copy === undefined) throw new Error('no copy');
  return copy;
}

export type Nights = Awaited<ReturnType<typeof nights>>;

// Media files and a backup directory, and runs of the nightly backup over them.
export async function nights() {
  const work = await mkdtemp(join(tmpdir(), 'kronaut-nightly-'));
  onTestFinished(() => rm(work, { recursive: true, force: true }));
  const [backupDir, mediaDir] = [join(work, 'backups'), join(work, 'media')];
  await mkdir(backupDir);
  const identity = await generateIdentity();
  const recipient = await identityToRecipient(identity);
  const logs: { level: number; msg: string }[] = [];
  const logger = pino({ base: null }, { write: (line: string) => logs.push(JSON.parse(line)) });
  // What the rows say about the files that a test encrypts, and which ones they call damaged.
  const hashes = new Map<string, Uint8Array>();
  const damaged = new Set<string>();
  const unreadable = new Set<string>();
  const broken = new Set<string>();

  const files = storedFilesIn(mediaDir);
  const opened: { readonly bytesRead: number }[] = [];
  const watched: StoredFiles = {
    ...files,
    async stat(key) {
      if (broken.has(key)) throw new Error('EIO');
      return await files.stat(key);
    },
    async open(key) {
      if (unreadable.has(key) || broken.has(key)) throw new Error('EIO');
      const file = await files.open(key);
      if (file !== null) opened.push(file.stream as ReadStream);
      return file;
    },
  };

  const livePath = (key: string) => join(mediaDir, key.slice(0, 2), key);
  const sourceFor = (own: string, to = recipient) => {
    const decrypter = new Decrypter();
    decrypter.addIdentity(own);
    return { backupDir, recipient: to, decrypter };
  };

  async function night(day: number, last: Last = new Map(), options: Night = {}) {
    const { to = recipient, room = true, lastRunDay = day - 1, publish = true } = options;
    const versions = new Set(options.versions ?? [1]);
    const counts: MediaCounts = { files: 0, bytes: 0, skipped: 0 };
    const copies = new Map<string, MediaCopy>();
    const staging = await stageCopies(backupDir, logger);
    const run = {
      stagingDir: staging.dir,
      ...{ backupDir, recipient: to, encrypter: backupEncrypter(to) },
      last: new Map(last),
      files: watched,
      known: {
        recipient: to,
        knowsKey: async (version: number) => versions.has(version),
        async rowsOf(keys: readonly string[]) {
          if (options.isDatabaseGone) throw new Error('database gone');
          return new Map(
            keys.map((key) => [
              key,
              { sha256: hashes.get(key) ?? null, isDamaged: damaged.has(key) },
            ]),
          );
        },
      },
      async hasRoom(_key: string, _bytes: number, canWait: boolean) {
        await options.beforeCopying?.();
        return typeof room === 'boolean' ? room : !canWait;
      },
      replaced: new Map(),
      unsafe: new Set<string>(),
      now: START.add({ hours: 24 * day }),
      lastRun: START.add({ hours: 24 * lastRunDay }),
      logger,
    };
    for await (const copy of copyChangedMedia(run, counts)) copies.set(copy.key, copy);
    if (publish) {
      const from = join(work, randomUUID());
      await writeFile(from, 'list');
      const failed = await staging.publish({ from, to: `${from}.media` }, run.replaced);
      for (const key of failed) run.unsafe.add(key);
    }
    await staging.discard();
    return { copies, counts, replaced: run.replaced, unsafe: run.unsafe, left: run.last };
  }

  return {
    ...{ work, backupDir, identity, logs, livePath, sourceFor, night },
    // The rows call these damaged, the disk doesn’t read those, and can’t even look at the last.
    ...{ damaged, unreadable, broken },
    pathOf: (copy: MediaCopy) =>
      join(backupDir, 'media-copies', copy.name.slice(0, 2), `${copy.name}.age`),
    // How much of the stored files was read since the last call.
    bytesRead: () => opened.splice(0).reduce((sum, file) => sum + file.bytesRead, 0),
    async store(key: string, bytes: Buffer): Promise<void> {
      await rm(livePath(key), { force: true });
      await storedFilesIn(mediaDir).putUnchecked(key, bytes);
    },
    async encryptAnew(key: string, plain: Buffer, sealing = TEST_SEALING): Promise<void> {
      await rm(livePath(key), { force: true });
      await putBytes(createLocalStore(mediaDir, sealing), key, plain);
      hashes.set(key, createHash('sha256').update(plain).digest());
    },
    async content(copy: MediaCopy): Promise<Buffer> {
      const chunks: Uint8Array[] = [];
      for await (const chunk of openCopy(sourceFor(identity), copy)) chunks.push(chunk);
      return Buffer.concat(chunks);
    },
    async allCopies(): Promise<string[]> {
      const entries = await readdir(join(backupDir, 'media-copies'), {
        recursive: true,
        withFileTypes: true,
      });
      return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    },
  };
}
