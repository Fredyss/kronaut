import { toDate } from '@kronaut/core';
import { type StoredFiles, storedFilesIn } from '@kronaut/media';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { DUMP_NAME, MANIFEST_NAME, MEDIA_PREFIX } from './archive.ts';
import {
  type AddEntry,
  createArchiveFile,
  PackClosedError,
  writeSealedTar,
} from './archive-file.ts';
import { dumpDatabase, mediaKeysNow, type Snapshot } from './dump.ts';
import { listMedia, logUnreadable, readStored } from './live-media.ts';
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
  { migrationUrl, now }: Pick<ExportDeps, 'migrationUrl' | 'now'>,
  snapshot: Snapshot,
  content: Pick<Manifest, 'format' | 'media'>,
): Promise<Manifest> {
  const manifest: Manifest = {
    format: content.format,
    created_at: now.toString({ smallestUnit: 'millisecond' }),
    schema_version: snapshot.schemaVersion,
    kek_versions: snapshot.kekVersions,
    // A key can be added while the backup runs, and the last files may need it.
    media_keys: { ...snapshot.mediaKeys, ...(await mediaKeysNow(migrationUrl)) },
    media: content.media,
  };
  const bytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  await add(MANIFEST_NAME, bytes.byteLength, () => single(bytes));
  return manifest;
}

// The size, or null for a file that is gone.
async function addFile(
  add: AddEntry,
  { files, logger }: { files: StoredFiles; logger: Logger },
  key: string,
): Promise<number | null> {
  return await readStored(files, key, async (source, size) => {
    await add(`${MEDIA_PREFIX}${key}`, size, () => source);
    return size;
  }).catch((error: unknown) => {
    // Then writing the archive failed, and the stored file is fine.
    if (error instanceof PackClosedError) throw error;
    return logUnreadable(logger, key)(error);
  });
}

async function addMedia(
  add: AddEntry,
  { mediaDir, logger }: Pick<ExportDeps, 'mediaDir' | 'logger'>,
): Promise<MediaCounts> {
  const files = storedFilesIn(mediaDir);
  const media: MediaCounts = { files: 0, bytes: 0, skipped: 0 };
  for (const key of await listMedia(files, logger)) {
    const size = await addFile(add, { files, logger }, key);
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
        return await addManifest(add, deps, snapshot, { format: FULL_FORMAT, media });
      });
    },
    deps.logger,
  );
  const exported = { path, manifest };
  logDone(deps, exported);
  return exported;
}
