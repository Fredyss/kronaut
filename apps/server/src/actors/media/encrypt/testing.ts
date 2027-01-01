import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Actor } from '@kronaut/db';
import {
  createLocalStore,
  fingerprintOf,
  type MediaStore,
  mediaKeys,
  storedFilesIn,
} from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { type Mock, vi } from 'vitest';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import type { Encrypting } from '../../../infrastructure/media-keys/media-folder.ts';
import { knownMediaKeys } from '../../../infrastructure/media-keys/media-keys.ts';
import type { Kept, LookSetup } from '../check/testing.ts';
import { type MediaEncryptDeps, mediaEncryptTask } from './task.ts';

const SYSTEM: Actor = { kind: 'system' };
const FIRST = TEST_SEALING.keys.newest.key;
const SECOND = randomBytes(32);

export interface ChangeOver {
  // Under both keys, and with what the database says about plain files.
  readonly store: MediaStore;
  readonly told: Mock<() => Promise<void>>;
  // Starts from a server that has never encrypted a file.
  reset(): Promise<void>;
  // Puts the file there as an older version of Kronaut did.
  plain(file: Kept, bytes?: Buffer): Promise<void>;
  // The version of the key it is under.
  formOf(file: Kept): Promise<number | 'plain' | 'gone'>;
  run(changed?: Partial<MediaEncryptDeps>, payload?: unknown, signal?: AbortSignal): Promise<void>;
  // The newest version that every file has, as the database knows it.
  encrypted(): Promise<number | null>;
  lastRun(): Promise<{ readonly outcome: string; readonly detail: string }>;
}

export function changeOverOf(s: LookSetup, version = 1): ChangeOver {
  const { root, db } = s.fx;
  const keys = new Map([
    [1, FIRST],
    [2, SECOND],
  ]);
  const sealing = {
    keys: mediaKeys(new Map([...keys].filter(([each]) => each <= version))),
    allowsPlain: async () => (await knownMediaKeys(db)).allowsPlain,
  };
  const store = createLocalStore(root, sealing);
  const told = vi.fn(async () => undefined);
  const encrypting: Encrypting = { version, holdsPlain: async () => false, tellMediaServer: told };
  const pathOf = ({ key }: Kept) => join(root, key.slice(0, 2), key);
  return {
    store,
    told,
    async reset() {
      told.mockClear();
      await s.query(sql`update instance_state set media_keys = '{}', media_encrypted = null`);
      for (const [each, key] of keys) {
        if (each > version) continue;
        await db.withActor(SYSTEM, (trx) =>
          sql`select record_media_key(${each}, ${fingerprintOf(key)})`.execute(trx),
        );
      }
    },
    async plain({ key, bytes }, other = bytes) {
      await store.delete(key);
      await storedFilesIn(root).putUnchecked(key, other);
    },
    async formOf(file) {
      const start = await readFile(pathOf(file)).catch(() => null);
      if (start === null) return 'gone';
      return start.equals(file.bytes) || start.byteLength < 16 ? 'plain' : start.readUInt32BE(12);
    },
    async run(changed = {}, payload = {}, abortSignal = undefined) {
      const deps = { ...s.deps, store, encrypting, ...changed };
      await mediaEncryptTask(deps)(payload, { abortSignal } as JobHelpers);
    },
    async encrypted() {
      const rows = await s.query(sql<{ media_encrypted: number | null }>`
        select media_encrypted from instance_state`);
      return rows[0]?.media_encrypted ?? null;
    },
    async lastRun() {
      const [run] = await s.query(sql<{ outcome: string; detail: string }>`
        select outcome, detail from cron_runs where task = ${CRON_TASKS.mediaEncrypt}
         order by id desc limit 1`);
      if (run === undefined) throw new Error('the job never ran');
      return run;
    },
  };
}
