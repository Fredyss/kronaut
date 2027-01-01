import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Actor, TenantDb } from '@kronaut/db';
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
import { expect, type Mock, vi } from 'vitest';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import type { Encrypting } from '../../../infrastructure/media-keys/media-folder.ts';
import { knownMediaKeys } from '../../../infrastructure/media-keys/media-keys.ts';
import { type Kept, type LookSetup, startLook } from '../check/testing.ts';
import type { Tenant } from '../testing/db.ts';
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
  // Of a last run that went well.
  detail(): Promise<Record<string, unknown>>;
  // The next part that is queued.
  waiting(): Promise<readonly unknown[]>;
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
  const lastRun = async () => {
    const [run] = await s.query(sql<{ outcome: string; detail: string }>`
      select outcome, detail from cron_runs where task = ${CRON_TASKS.mediaEncrypt}
       order by id desc limit 1`);
    if (run === undefined) throw new Error('the job never ran');
    return run;
  };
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
    lastRun,
    async detail() {
      const { outcome, detail } = await lastRun();
      expect(outcome).toBe('ok');
      return JSON.parse(detail) as Record<string, unknown>;
    },
    waiting: () =>
      s.query(sql<unknown>`
        select payload->'from' as "from", (payload->>'version')::int as version,
               payload->>'failed' as failed
          from graphile_worker._private_jobs where key = 'media_encrypt'`),
  };
}

export interface ChangeOverSetup {
  readonly s: LookSetup;
  readonly over: ChangeOver;
  readonly a: Tenant;
  readonly b: Tenant;
  clear(): Promise<void>;
  plainImage(tenant?: Tenant): Promise<Kept>;
  // In the order in which a run comes to them.
  twoImages(): Promise<[Kept, Kept]>;
}

export async function startChangeOver(
  test: Parameters<typeof startLook>[0],
  label: string,
): Promise<ChangeOverSetup> {
  const s = await startLook(test, label);
  const { a, b } = s.fx;
  await installJobQueue(test.ownerUrl, s.owner);
  const over = changeOverOf(s);
  const plainImage = async (tenant = a) => {
    const image = await s.image(tenant);
    await over.plain(image);
    return image;
  };
  return {
    ...{ s, over, a, b, plainImage },
    async clear() {
      await s.query(sql`truncate media_assets, brand_logos cascade`);
      await s.query(sql`delete from cron_runs`);
      await s.query(
        sql`select graphile_worker.remove_job(key) from graphile_worker.jobs where key is not null`,
      );
      await s.closed(a, null);
      await s.closed(b, null);
      await over.reset();
    },
    async twoImages() {
      const [one, two] = [await plainImage(), await plainImage()];
      return one.key < two.key ? [one, two] : [two, one];
    },
  };
}

// The lock that the final delete of a workspace holds while it removes the files.
export const finalDelete = (workspaceId: string) => (trx: TenantDb) =>
  sql`select 1 from workspaces where id = ${workspaceId} for update`.execute(trx);
