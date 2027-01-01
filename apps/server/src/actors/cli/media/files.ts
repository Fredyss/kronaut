import { readdir } from 'node:fs/promises';
import type { Database } from '@kronaut/db';
import { mediaKeyFaults, openFolder } from '@kronaut/media';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { knownMediaKeys, readMediaKeys } from '../../../infrastructure/media-keys/media-keys.ts';
import { CommandError } from '../errors.ts';

const SERVER_CONNECTIONS = '^kronaut-(all|api|worker|broker|jobs-.*)$';

async function requireStopped(db: Database): Promise<void> {
  const { rows } = await db.withActor({ kind: 'cli' }, (trx) =>
    sql<{ running: boolean }>`
      select exists (
        select 1 from pg_stat_activity
         where datname = current_database() and application_name ~ ${SERVER_CONNECTIONS}
      ) as running`.execute(trx),
  );
  if (rows[0]?.running !== false) throw new CommandError((m) => m.media_key_server_running({}));
}

export interface ForgetKeyDeps {
  readonly db: Database;
  readonly mediaKeysDir: string;
}

// Refuses a key that is still there: every file it opens would be asked for again for nothing.
export async function requireLostKey(
  { db, mediaKeysDir }: ForgetKeyDeps,
  version: number,
): Promise<void> {
  const fingerprint = (await knownMediaKeys(db)).fingerprints.get(version);
  if (fingerprint === undefined) throw new CommandError((m) => m.media_key_unknown({ version }));
  const keys = await readMediaKeys(mediaKeysDir);
  const faults = await mediaKeyFaults(keys, new Map([[version, fingerprint]]));
  if (faults.length === 0) throw new CommandError((m) => m.media_key_not_lost({ version }));
}

export async function forgetKey(deps: ForgetKeyDeps, version: number): Promise<void> {
  await requireLostKey(deps, version);
  await requireStopped(deps.db);
  await deps.db.withActor({ kind: 'cli' }, (trx) =>
    sql`select forget_media_key(${version})`.execute(trx),
  );
}

export interface OpenFilesDeps {
  readonly mediaKeysDir: string;
  readonly logger: Logger;
}

export async function openFiles(
  { mediaKeysDir, logger }: OpenFilesDeps,
  from: string,
  to: string,
): Promise<{ readonly files: number; readonly kept: number }> {
  const keys = await readMediaKeys(mediaKeysDir);
  const nothing = () => new CommandError((m) => m.media_open_none({ from }));
  await readdir(from).catch(() => {
    throw nothing();
  });
  const { files, kept, failed } = await openFolder({ from, to, keys });
  for (const [key, err] of failed) logger.error({ key, err }, 'a media file could not be opened');
  if (failed.size > 0) {
    throw new CommandError((m) => m.media_open_failed({ count: failed.size, files }));
  }
  if (files + kept === 0) throw nothing();
  return { files, kept };
}
