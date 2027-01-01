import type { Actor, Database, TenantDb } from '@kronaut/db';
import {
  fingerprintOf,
  type MediaKeyFault,
  MediaKeyFolderError,
  type MediaKeys,
  type MediaState,
  mediaKeyFaults,
  mediaKeysIn,
} from '@kronaut/media';
import { sql } from 'kysely';
import { ConfigError } from '../../base/config/env.ts';

const VARIABLE = 'KRONAUT_MEDIA_KEYS_DIR';
const SYSTEM: Actor = { kind: 'system' };

export async function readMediaKeys(dir: string): Promise<MediaKeys> {
  try {
    return await mediaKeysIn(dir);
  } catch (err) {
    if (err instanceof MediaKeyFolderError) throw new ConfigError(VARIABLE, err.message);
    throw err;
  }
}

export async function knownMediaKeys(db: Database): Promise<MediaState> {
  const state = await db.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('instance_state')
      .select(['media_encrypted', sql<Record<string, string>>`media_keys`.as('fingerprints')])
      .executeTakeFirst(),
  );
  const fingerprints = Object.entries(state?.fingerprints ?? {});
  return {
    fingerprints: new Map(
      fingerprints.map(([version, hex]) => [Number(version), Buffer.from(hex, 'hex')]),
    ),
    allowsPlain: state === undefined || state.media_encrypted === null,
  };
}

// The newest key version that every file has reached, or null while plain files are still read.
export async function encryptedVersion(db: Database): Promise<number | null> {
  const state = await db.withActor(SYSTEM, (trx) =>
    trx.selectFrom('instance_state').select('media_encrypted').executeTakeFirst(),
  );
  return state?.media_encrypted ?? null;
}

// Why the change-over to encrypted files isn't over, although every file had its turn.
export const LEFT = [
  'closed_workspace',
  'missing_file',
  'temporary_file',
  'unread_workspace',
] as const;
export type Left = (typeof LEFT)[number];

export interface MediaEncryption {
  // The newest key version, or null before the app has stored one.
  readonly mediaKey: number | null;
  // Whether every file that isn't damaged is under that version.
  readonly encrypted: boolean;
}

export async function mediaEncryption(trx: TenantDb): Promise<MediaEncryption> {
  const { rows } = await sql<{ newest: number | null; reached: number | null }>`
    select (select max(version::int) from jsonb_object_keys(media_keys) version) as newest,
           media_encrypted as reached
      from instance_state`.execute(trx);
  const { newest = null, reached = null } = rows[0] ?? {};
  return { mediaKey: newest, encrypted: newest !== null && reached === newest };
}

export async function recordEncrypted(db: Database, version: number): Promise<void> {
  await db.withActor(SYSTEM, (trx) => sql`select record_media_encrypted(${version})`.execute(trx));
}

function named(faults: readonly MediaKeyFault[], problem: MediaKeyFault['problem']): string {
  return faults
    .filter((fault) => fault.problem === problem)
    .map(({ version }) => version)
    .join(', ');
}

function refuse(faults: readonly MediaKeyFault[], dir: string): void {
  if (faults.length === 0) return;
  const [missing, different] = [named(faults, 'missing'), named(faults, 'different')];
  const problems = [
    ...(missing === '' ? [] : [`${dir} lacks the media key ${missing}`]),
    ...(different === ''
      ? []
      : [`the media key ${different} in ${dir} isn't the one that this database knows`]),
  ];
  throw new ConfigError(
    VARIABLE,
    `${problems.join(', and ')}. Bring back the file from your copy of the secrets, then start app, broker and media anew. Only when a key is lost for good, and the files with it, run: kronaut media forget-key <version>`,
  );
}

// For the broker, which starts before the app: a version that has no fingerprint yet is no difference.
export async function compareMediaKeys(db: Database, dir: string, keys: MediaKeys): Promise<void> {
  refuse(await mediaKeyFaults(keys, (await knownMediaKeys(db)).fingerprints), dir);
}

// Compares first, so a wrong folder never adds a fingerprint.
export async function recordMediaKeys(db: Database, dir: string, keys: MediaKeys): Promise<void> {
  await compareMediaKeys(db, dir, keys);
  await db.withActor(SYSTEM, async (trx) => {
    for (const [version, key] of keys.all()) {
      await sql`select record_media_key(${version}, ${fingerprintOf(key)})`.execute(trx);
    }
  });
  await compareMediaKeys(db, dir, keys);
}
