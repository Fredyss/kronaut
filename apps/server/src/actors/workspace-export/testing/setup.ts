import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodePublicId, encodePublicId, type Role } from '@kronaut/core';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { createLocalStore, type MediaStore, storageKey } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import type { Hono } from 'hono';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import type { BrokerClient } from '../../../base/broker/client.ts';
import {
  type Auth,
  BASE,
  createTestInstance,
  createTestUser,
  insertTestGrant,
  loginAs,
  provisionTestWorkspace,
  randomGrantToken,
  requestAs,
} from '../../../base/http/testing.ts';
import { type DeletionLog, deletionLogIn } from '../../../infrastructure/deletion-log/log.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { startTestBroker } from '../../../testing/broker.ts';
import { type ExportFiles, exportFilesIn } from '../files.ts';
import type { ExportDeps } from '../run.ts';
import type { ExportRef } from '../store.ts';

const CLI: Actor = { kind: 'cli' };

export interface Tenant {
  readonly label: string;
  readonly userId: string;
  readonly workspaceId: string;
  readonly auth: Auth;
}

export interface ExportsDb {
  readonly db: Database;
  readonly owner: Database;
  readonly app: Hono;
  readonly store: MediaStore;
  readonly files: ExportFiles;
  readonly deps: ExportDeps;
  readonly deletionLog: DeletionLog;
  readonly broker: BrokerClient;
  readonly logged: string[];
  clock: Temporal.Instant | null;
  tenant(label: string): Promise<Tenant>;
  member(tenant: Tenant, label: string, role: Role): Promise<Auth>;
  grant(tenant: Tenant, scopes: readonly string[]): Promise<Auth>;
  call(
    auth: Auth,
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<Response>;
  pathOf(tenant: Tenant, ref?: ExportRef): string;
  request(tenant: Tenant): Promise<ExportRef>;
  row(ref: ExportRef): Promise<Record<string, unknown> | undefined>;
  query<T>(query: RawBuilder<T>): Promise<T[]>;
  zipPath(ref: ExportRef): string;
  listed(): Promise<string[]>;
  stop(): Promise<void>;
}

export async function startExports(urls: {
  readonly appUrl: string;
  readonly ownerUrl: string;
  readonly brokerUrl: string;
}): Promise<ExportsDb> {
  const db = createDatabase({ connectionString: urls.appUrl });
  const owner = createDatabase({ connectionString: urls.ownerUrl });
  await installJobQueue(urls.ownerUrl, owner);
  const root = await mkdtemp(join(tmpdir(), 'kronaut-exports-'));
  const store = createLocalStore(join(root, 'media'), TEST_SEALING);
  const files = exportFilesIn(root, TEST_SEALING);
  await files.prepare();
  const logged: string[] = [];
  const logger = pino({ level: 'info' }, { write: (line: string) => logged.push(line) });
  const deletionLog = deletionLogIn(root, logger);
  await deletionLog.ensure();
  const broker = startTestBroker(urls.brokerUrl, {
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
  });
  const instance = createTestInstance({
    db,
    store,
    exportFiles: files,
    deletionLog,
    logger,
    clock: () => started.clock ?? Temporal.Now.instant(),
  });
  const query = async <T>(statement: RawBuilder<T>): Promise<T[]> =>
    await owner.withActor(CLI, async (trx) => (await statement.execute(trx)).rows);

  const started: ExportsDb = {
    db,
    owner,
    app: instance.app,
    store,
    files,
    deps: { db, store, files, logger, now: () => Temporal.Now.instant() },
    deletionLog,
    broker: broker.client,
    logged,
    clock: null,
    async tenant(label) {
      const userId = await createTestUser(db, label);
      const workspaceId = await provisionTestWorkspace(db, userId, label);
      return { label, userId, workspaceId, auth: await loginAs(instance.app, label) };
    },
    async member(tenant, label, role) {
      const userId = await createTestUser(db, label);
      await query(sql`insert into memberships (workspace_id, user_id, role)
                      values (${tenant.workspaceId}, ${userId}, ${role})`);
      return await loginAs(instance.app, label);
    },
    async grant({ workspaceId, userId: sponsorUserId }, scopes) {
      const token = randomGrantToken();
      const spec = { workspaceId, sponsorUserId, scopes };
      await owner.withActor(CLI, (trx) =>
        insertTestGrant(trx, instance.deps.keys.grant, token, spec),
      );
      return { bearer: token };
    },
    call(auth, method, path, body) {
      return requestAs(instance.app, auth, { method, url: `${BASE}${path}`, body });
    },
    pathOf({ workspaceId }, ref) {
      const path = `/v1/workspaces/${encodePublicId('workspace', workspaceId)}/exports`;
      return ref === undefined ? path : `${path}/${encodePublicId('workspaceExport', ref.id)}`;
    },
    async request(tenant) {
      const response = await started.call(tenant.auth, 'POST', started.pathOf(tenant));
      if (response.status !== 202) throw new Error(`the request answered ${response.status}`);
      const { id } = (await response.json()) as { id: string };
      return {
        workspaceId: tenant.workspaceId,
        id: decodePublicId('workspaceExport', id) ?? '',
      };
    },
    async row({ id }) {
      const rows = await query(sql<Record<string, unknown>>`
        select * from workspace_exports where id = ${id}`);
      return rows[0];
    },
    query,
    zipPath: ({ id }) => join(root, 'exports', `${id}.zip`),
    async listed() {
      return (await readdir(join(root, 'exports'))).sort();
    },
    async stop() {
      await broker.stop();
      await db.destroy();
      await owner.destroy();
      await rm(root, { recursive: true, force: true });
    },
  };
  return started;
}

export function sha256(data: Buffer): Buffer {
  return createHash('sha256').update(data).digest();
}

export async function putFile({ store }: ExportsDb, key: string, data: Buffer): Promise<void> {
  await store.put(key, data, sha256(data));
}

export async function addMediaFile(
  exports: ExportsDb,
  workspaceId: string,
  data: Buffer | null,
  mime = 'image/png',
): Promise<string> {
  const key = storageKey(workspaceId, randomBytes(32));
  if (data !== null) await putFile(exports, key, data);
  const id = randomUUID();
  await exports.query(sql`
    insert into media_assets (workspace_id, id, kind, state, storage_key, sha256, mime, bytes)
    values (${workspaceId}, ${id}, ${mime.split('/')[0]}, 'ready', ${key}, 
            ${data === null ? randomBytes(32) : sha256(data)}, ${mime}, ${data?.length ?? 1})`);
  return id;
}
