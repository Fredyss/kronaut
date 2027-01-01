import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Actor, createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { type MediaStore, storageKey } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { type RawBuilder, sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { vi } from 'vitest';
import type { MediaCheckPlace } from '../../../infrastructure/jobs/media-jobs.ts';
import { POSTER_TRANSFORM } from '../../../records/original-availability/thumbnail.ts';
import {
  type MediaDb,
  nothingLeft,
  stagingUnder,
  startMediaDb,
  type Tenant,
} from '../testing/db.ts';
import { pngFixture } from '../testing.ts';
import { type LookDeps, lookAtFiles } from './look.ts';
import type { MediaCheckDeps } from './task.ts';

const CLI: Actor = { kind: 'cli' };

export interface Kept {
  readonly id: string;
  readonly key: string;
  readonly bytes: Buffer;
  readonly sha256: Buffer;
}

export interface KeptVideo extends Kept {
  readonly thumbnail: Kept;
}

interface TestDatabase {
  readonly ownerUrl: string;
  readonly appUrl: string;
  stop(): Promise<void>;
}

type MarkedTable = 'media_assets' | 'media_renditions' | 'brand_logos';

export interface LookSetup {
  readonly fx: MediaDb;
  readonly owner: Database;
  readonly deps: MediaCheckDeps;
  readonly log: { readonly error: ReturnType<typeof vi.fn> };
  image(tenant: Tenant): Promise<Kept>;
  video(tenant: Tenant, columns?: Record<string, unknown>): Promise<KeptVideo>;
  logo(tenant: Tenant): Promise<Kept>;
  damage(file: Kept, bytes?: Buffer | null): Promise<void>;
  putBack(file: Kept): Promise<void>;
  marked(table: MarkedTable, file: Kept): Promise<boolean>;
  mark(table: MarkedTable, file: Kept): Promise<void>;
  // The width of the picture that the video tool gives from now on.
  drawing(width: number): Promise<void>;
  // What the video tool read last.
  lastRead(): Promise<Buffer>;
  // The database takes no other time than now, so its trigger is off for this one statement.
  closed(tenant: Tenant, hoursAgo: number | null): Promise<void>;
  query<T>(statement: RawBuilder<T>): Promise<readonly T[]>;
  // The store with files that are there and can't be opened, as when they belong to somebody else.
  shut(code: string, isShut?: () => boolean): MediaStore;
  // Runs something while publishing is paused.
  paused<T>(run: () => Promise<T>): Promise<T>;
  look(
    options?: Partial<LookDeps> & { from?: MediaCheckPlace; signal?: AbortSignal },
  ): ReturnType<typeof lookAtFiles>;
  stop(): Promise<void>;
}

const hashOf = (bytes: Buffer) => createHash('sha256').update(bytes).digest();

async function fakeVideoTool(dir: string) {
  const path = join(dir, 'ffmpeg');
  const [frame, seen] = [join(dir, 'frame.png'), join(dir, 'seen')];
  await writeFile(path, `#!/bin/sh\ncp "$6" "${seen}"\ncat "${frame}"\n`);
  await chmod(path, 0o755);
  return {
    path,
    drawing: (width: number) => writeFile(frame, pngFixture({ width, height: 18 })),
    lastRead: () => readFile(seen),
  };
}

export async function closeHoursAgo(trx: TenantDb, workspaceId: string, hours: number | null) {
  await sql`set local session_replication_role = replica`.execute(trx);
  await sql`
    update workspaces set deletion_requested_at = now() - make_interval(hours => ${hours}::int)
     where id = ${workspaceId}`.execute(trx);
}

// Rows and files of its own making: these tests are about what lies in the store, not about how it got there.
export async function startLook(test: TestDatabase, label: string): Promise<LookSetup> {
  const fx = await startMediaDb(test, label, { staging: stagingUnder });
  const owner = createDatabase({ connectionString: test.ownerUrl });
  const { store, staging, db } = fx;
  const dir = await mkdtemp(join(tmpdir(), 'kronaut-video-tool-'));
  const tool = await fakeVideoTool(dir);
  await tool.drawing(32);
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const deps: MediaCheckDeps = {
    db,
    store,
    staging,
    logger: log as never,
    now: () => Temporal.Now.instant(),
    tools: { ffmpeg: tool.path },
    encrypting: nothingLeft(),
  };
  const query = async <T>(statement: RawBuilder<T>) =>
    (await owner.withActor(CLI, (trx) => statement.execute(trx))).rows;
  await query(sql`insert into instance_state (instance_id) values (${randomUUID()})`);

  const stored = async ({ workspaceId }: Tenant, extension?: string) => {
    const bytes = randomBytes(64);
    const sha256 = hashOf(bytes);
    const key = storageKey(workspaceId, sha256, extension);
    await putBytes(store, key, bytes);
    return { key, bytes, sha256 };
  };
  const asset = async (trx: TenantDb, tenant: Tenant, columns: Record<string, unknown>) => {
    const file = await stored(tenant);
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        workspace_id: tenant.workspaceId,
        ...{ kind: 'image', state: 'ready', storage_key: file.key, sha256: file.sha256 },
        ...{ mime: 'image/png', bytes: String(file.bytes.byteLength), width: 32, height: 18 },
        ...columns,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return { id, ...file };
  };

  return {
    fx,
    owner,
    deps,
    log,
    query,
    image: (tenant) => owner.withActor(CLI, (trx) => asset(trx, tenant, {})),
    video: (tenant, columns = {}) =>
      owner.withActor(CLI, async (trx) => {
        const video = { kind: 'video', mime: 'video/mp4', duration_ms: 4000, ...columns };
        const original = await asset(trx, tenant, video);
        const thumbnail = await stored(tenant);
        const { id } = await trx
          .insertInto('media_renditions')
          .values({
            ...{ workspace_id: tenant.workspaceId, media_asset_id: original.id },
            ...{ purpose: 'thumb_768', transform_hash: POSTER_TRANSFORM, mime: 'image/webp' },
            ...{ storage_key: thumbnail.key, sha256: thumbnail.sha256, bytes: '64' },
          })
          .returning('id')
          .executeTakeFirstOrThrow();
        return { ...original, thumbnail: { id, ...thumbnail } };
      }),
    logo: (tenant) =>
      owner.withActor(CLI, async (trx) => {
        const { workspaceId: workspace_id } = tenant;
        const name = randomBytes(4).toString('hex');
        const brand = await trx
          .insertInto('brands')
          .values({ workspace_id, name, slug: name })
          .returning('id')
          .executeTakeFirstOrThrow();
        const file = await stored(tenant, 'png');
        const { id } = await trx
          .insertInto('brand_logos')
          .values({
            ...{ workspace_id, brand_id: brand.id, storage_key: file.key },
            ...{ sha256: file.sha256, bytes: 64, width: 32, height: 18 },
          })
          .returning('id')
          .executeTakeFirstOrThrow();
        return { id, ...file };
      }),
    async damage({ key }, bytes = Buffer.from('other bytes')) {
      await store.delete(key);
      if (bytes !== null) await putBytes(store, key, bytes);
    },
    async putBack({ key, bytes }) {
      await store.delete(key);
      await putBytes(store, key, bytes);
    },
    async marked(table, { id }) {
      const rows = await query(
        sql<{
          m: boolean;
        }>`select damaged_at is not null as m from ${sql.table(table)} where id = ${id}`,
      );
      if (rows[0] === undefined) throw new Error(`no row in ${table}`);
      return rows[0].m;
    },
    async mark(table, { id }) {
      await query(sql`update ${sql.table(table)} set damaged_at = now() where id = ${id}`);
    },
    shut(code, isShut = () => true) {
      const refused = () => Object.assign(new Error('refused'), { code });
      return {
        ...store,
        open: async (...given) => {
          if (isShut()) throw refused();
          return await store.open(...given);
        },
        check: async (...given) =>
          isShut() ? { state: 'away', cause: refused() } : await store.check(...given),
      };
    },
    async paused(run) {
      await query(
        sql`update instance_state set publishing_paused = true, paused_reason = 'operator'`,
      );
      try {
        return await run();
      } finally {
        await query(sql`update instance_state set publishing_paused = false, paused_reason = null`);
      }
    },
    async closed({ workspaceId }, hoursAgo) {
      await owner.withActor(CLI, (trx) => closeHoursAgo(trx, workspaceId, hoursAgo));
    },
    drawing: tool.drawing,
    lastRead: tool.lastRead,
    look({ from = 'start', signal = new AbortController().signal, ...changed } = {}) {
      return lookAtFiles({ ...deps, ...changed }, from, signal);
    },
    async stop() {
      await fx.stop();
      await owner.destroy();
      await test.stop();
      await rm(dir, { recursive: true, force: true });
    },
  };
}
