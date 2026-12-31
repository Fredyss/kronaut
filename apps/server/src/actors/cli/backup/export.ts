import type { Readable } from 'node:stream';
import { toDate } from '@kronaut/core';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { DUMP_NAME, MANIFEST_NAME, MEDIA_PREFIX } from './archive.ts';
import { type AddEntry, createArchiveFile, writeSealedTar } from './archive-file.ts';
import { ignoreLateErrors } from './disk-names.ts';
import { dumpDatabase, type Snapshot } from './dump.ts';
import { listMedia, logUnreadable } from './live-media.ts';
import { FULL_FORMAT, type Manifest, type MediaCounts } from './manifest.ts';
import { type PgTools, requireMajor } from './pg-tools.ts';
import { backupEncrypter } from './seal.ts';

export interface ExportDeps {
  readonly migrationUrl: string;
  readonly recipient: string;
  readonly mediaDir: string;
  readonly pg: PgTools;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
}

export interface ExportResult {
  readonly path: string;
  readonly manifest: Manifest;
}

async function* single(bytes: Uint8Array): AsyncGenerator<Uint8Array> {
  yield bytes;
}

export async function addManifest(
  add: AddEntry,
  now: Temporal.Instant,
  snapshot: Snapshot,
  content: Pick<Manifest, 'format' | 'media'>,
): Promise<Manifest> {
  const manifest: Manifest = {
    format: content.format,
    created_at: now.toString({ smallestUnit: 'millisecond' }),
    schema_version: snapshot.schemaVersion,
    kek_versions: snapshot.kekVersions,
    media: content.media,
  };
  const bytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  await add(MANIFEST_NAME, bytes.byteLength, () => single(bytes));
  return manifest;
}

// The size, or null for a file that is gone.
async function addFile(add: AddEntry, store: MediaStore, key: string): Promise<number | null> {
  const opened = await store.open(key);
  if (opened === null) return null;
  const stream = ignoreLateErrors(opened.stream as Readable);
  try {
    await add(`${MEDIA_PREFIX}${key}`, opened.size, () => stream as AsyncIterable<Uint8Array>);
  } finally {
    stream.destroy();
  }
  return opened.size;
}

async function addMedia(
  add: AddEntry,
  { mediaDir, logger }: Pick<ExportDeps, 'mediaDir' | 'logger'>,
): Promise<MediaCounts> {
  const store = createLocalStore(mediaDir);
  const media: MediaCounts = { files: 0, bytes: 0, skipped: 0 };
  for (const key of await listMedia(mediaDir, logger)) {
    const size = await addFile(add, store, key).catch(logUnreadable(logger, key));
    if (size === null) {
      media.skipped += 1;
      continue;
    }
    media.files += 1;
    media.bytes += size;
  }
  return media;
}

export function logDone({ logger }: ExportDeps, { path, manifest }: ExportResult): void {
  const { schema_version, kek_versions, media } = manifest;
  logger.info({ file: path, schema_version, kek_versions, media }, 'export complete');
}

export async function exportArchive(deps: ExportDeps, out: string): Promise<ExportResult> {
  const encrypter = backupEncrypter(deps.recipient);
  const { path, result: manifest } = await createArchiveFile(
    out,
    () => requireMajor(deps.pg, 'pg_dump'),
    async ({ handle, workDir }) => {
      const { snapshot, dump } = await dumpDatabase(deps, `${workDir}/${DUMP_NAME}`);
      return await writeSealedTar(handle, encrypter, toDate(deps.now), async (add) => {
        await add(DUMP_NAME, dump.size, () => dump.read());
        const media = await addMedia(add, deps);
        return await addManifest(add, deps.now, snapshot, { format: FULL_FORMAT, media });
      });
    },
    deps.logger,
  );
  const exported = { path, manifest };
  logDone(deps, exported);
  return exported;
}
