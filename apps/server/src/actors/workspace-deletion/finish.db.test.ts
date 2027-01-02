import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createStaging, type Staging } from '@kronaut/media';
import { stagePart, TEST_SEALING } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { finish } from '../../flow/workspace-deletion/finish.ts';
import { readLog } from '../../infrastructure/deletion-log/read.ts';
import { lockWaiters, whileHeld } from '../../testing/lock-wait.ts';
import { runExport } from '../workspace-export/run.ts';
import { fillTenantTables } from '../workspace-export/testing/fill.ts';
import {
  addMediaFile,
  type ExportsDb,
  putFile,
  startExports,
  type Tenant,
} from '../workspace-export/testing/setup.ts';
import { finishDeletions } from './tasks.ts';
import { deletionDepsOf, requestedHoursAgo, undoPath, workspacePath } from './testing.ts';

let test: TestDatabase;
let exports: ExportsDb;
let tenant: Tenant;
let staged: string;
let staging: Staging;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
  staged = await mkdtemp(join(tmpdir(), 'kronaut-staging-'));
  staging = createStaging(staged, TEST_SEALING);
});

afterAll(async () => {
  await exports?.stop();
  await test?.stop();
  await rm(staged, { recursive: true, force: true });
});

beforeEach(async () => {
  tenant = await exports.tenant(`finish-${++count}`);
});

const run = (workspaceId = tenant.workspaceId) => finish(deletionDepsOf(exports), workspaceId);

async function close({ auth, label, workspaceId }: Tenant = tenant, hours = 169): Promise<void> {
  const path = workspacePath({ workspaceId }, '/deletion');
  expect((await exports.call(auth, 'POST', path, { name: label })).status).toBe(200);
  await requestedHoursAgo(exports.owner, workspaceId, hours);
}

// A channel that has been disconnected long ago needs no more time to take its access back.
async function revokedLongAgo(): Promise<void> {
  await exports.query(sql`
    update social_accounts set status_changed_at = now() - interval '3 hours'
     where workspace_id = ${tenant.workspaceId}`);
}

// The filled rows name parents at random. These hang off a parent alone, or hold on to one that goes too.
async function linkRows({ workspaceId: id }: Tenant): Promise<void> {
  const keyId = randomUUID();
  await exports.owner.withActor({ kind: 'cli' }, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const statements = [
      sql`insert into provider_app_keys (id, provider_app_id, kid, alg, public_jwk, ciphertext, nonce, wrapped_dek, kek_version)
          select ${keyId}, a.id, ${keyId}, 'ES256', '{}', 'c', 'n', 'd', 1 from provider_apps a where a.workspace_id = ${id}`,
      sql`update social_accounts a set provider_app_id = p.id
            from provider_apps p where p.workspace_id = ${id} and a.workspace_id = ${id}`,
      sql`update account_credentials c set social_account_id = a.id, client_key_id = ${keyId}
            from social_accounts a where a.workspace_id = ${id} and c.workspace_id = ${id}`,
      sql`update rss_feed_channels c set feed_id = f.id, social_account_id = a.id
            from rss_feeds f, social_accounts a
           where f.workspace_id = ${id} and a.workspace_id = ${id} and c.workspace_id = ${id}`,
      sql`update rss_items i set feed_id = f.id
            from rss_feeds f where f.workspace_id = ${id} and i.workspace_id = ${id}`,
      sql`update short_links l set destination_id = d.id
            from post_destinations d where d.workspace_id = ${id} and l.workspace_id = ${id}`,
    ];
    for (const statement of statements) await statement.execute(trx);
  });
}

async function rowsPerTable(workspaceId: string): Promise<Record<string, number>> {
  const tables = await exports.query(sql<{ name: string }>`
    select c.relname as name from pg_class c
      join pg_attribute a on a.attrelid = c.oid and a.attname = 'workspace_id'
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relispartition
     order by 1`);
  const counts: Record<string, number> = {};
  for (const { name } of tables) {
    const [row] = await exports.query(sql<{ n: string }>`
      select count(*) as n from ${sql.table(name)} where workspace_id = ${workspaceId}`);
    counts[name] = Number(row?.n);
  }
  return counts;
}

async function receipts(subjectId: string) {
  return await exports.query(sql<{ subject_kind: string; counts: Record<string, number> }>`
    select subject_kind, counts from deletion_receipts where subject_id = ${subjectId}`);
}

async function exists(workspaceId = tenant.workspaceId): Promise<boolean> {
  const rows = await exports.query(sql`select 1 from workspaces where id = ${workspaceId}`);
  return rows.length === 1;
}

async function organizationOf(workspaceId: string): Promise<string> {
  const [row] = await exports.query(sql<{ id: string }>`
    select organization_id as id from workspaces where id = ${workspaceId}`);
  return row?.id ?? '';
}

async function secondWorkspace(): Promise<string> {
  const organization = await organizationOf(tenant.workspaceId);
  const [row] = await exports.query(sql<{ id: string }>`
    insert into workspaces (organization_id, name, slug, timezone)
    values (${organization}, 'Second', ${`${tenant.label}-second`}, 'Europe/Prague') returning id`);
  return row?.id ?? '';
}

interface StoredFiles {
  readonly master: string;
  readonly rendition: string;
  readonly logo: string;
  readonly upload: string;
}

// The upload is a video that was never finished, so it only has parts.
async function putFiles({ workspaceId: id }: Tenant): Promise<StoredFiles> {
  const [asset] = await exports.query(sql<{ id: string; key: string }>`
    select id, storage_key as key from media_assets where workspace_id = ${id} and mime = 'image/png'`);
  const rendition = `${randomBytes(32).toString('hex')}.jpg`;
  await exports.query(sql`
    update media_renditions set storage_key = ${rendition} where workspace_id = ${id}`);
  await putFile(exports, rendition, Buffer.from('a poster'));
  const logo = `${randomBytes(32).toString('hex')}.png`;
  await exports.query(sql`update brand_logos set storage_key = ${logo} where workspace_id = ${id}`);
  await putFile(exports, logo, Buffer.from('a logo'));
  const upload = randomBytes(32).toString('hex');
  await exports.query(sql`
    insert into media_assets (workspace_id, kind, state, storage_key, mime, bytes)
    values (${id}, 'video', 'uploading', ${upload}, 'video/mp4', 6)`);
  await stagePart(staging, { key: upload, part: 1 }, Buffer.from('a part'));
  return { master: asset?.key ?? '', rendition, logo, upload };
}

async function stored({ master, rendition, logo, upload }: StoredFiles): Promise<boolean[]> {
  return [
    await exports.store.has(master),
    await exports.store.has(rendition),
    await exports.store.has(logo),
    (await staging.parts(upload)).size === 1,
  ];
}

async function setPaused(on: boolean): Promise<void> {
  await exports.query(sql`
    insert into instance_state (instance_id) values (gen_random_uuid()) on conflict do nothing`);
  await exports.query(sql`
    update instance_state set publishing_paused = ${on}, paused_reason = ${on ? 'operator' : null}`);
}

describe('deleting for good', () => {
  it('knows every table that names a file', async () => {
    const rows = await exports.query(sql<{ name: string }>`
      select table_name as name from information_schema.columns
       where table_schema = 'public' and column_name = 'storage_key' order by 1`);
    expect(rows.map((row) => row.name)).toEqual([
      'brand_logos',
      'media_assets',
      'media_renditions',
    ]);
  });

  it('removes every row and file of the workspace and leaves the others alone', async () => {
    const other = await exports.tenant(`${tenant.label}-other`);
    for (const one of [tenant, other]) {
      await fillTenantTables(exports.owner, one);
      await linkRows(one);
      await addMediaFile(exports, one.workspaceId, Buffer.from('a picture'));
      await runExport(exports.deps, await exports.request(one), { final: true });
    }
    const keys = await Promise.all([tenant, other].map(putFiles));
    const [mine, theirs] = keys as [StoredFiles, StoredFiles];
    const before = await rowsPerTable(other.workspaceId);
    const files = await exports.listed();
    const organization = await organizationOf(tenant.workspaceId);
    const audited = (await rowsPerTable(tenant.workspaceId)).audit_events ?? 0;
    expect(Object.values(before).every((n) => n > 0)).toBe(true);
    expect(await stored(mine)).toEqual([true, true, true, true]);

    await close();
    expect(await run()).toBe('revoking');
    await revokedLongAgo();
    expect(await finish(deletionDepsOf(exports, staging), tenant.workspaceId)).toBe('deleted');

    const after = await rowsPerTable(tenant.workspaceId);
    expect(Object.entries(after).filter(([, n]) => n > 0)).toEqual([]);
    expect(await exists()).toBe(false);
    expect(await stored(mine)).toEqual([false, false, false, false]);
    expect(await stored(theirs)).toEqual([true, true, true, true]);
    expect(await rowsPerTable(other.workspaceId)).toEqual(before);
    expect((await exports.listed()).length).toBe(files.length - 1);

    const [receipt] = await receipts(tenant.workspaceId);
    expect(receipt).toMatchObject({
      subject_kind: 'workspace',
      counts: { posts: 1, media: 3, channels: 1, members: 1 },
    });
    expect(receipt?.counts.audit_rows).toBeGreaterThan(audited);
    expect(await receipts(organization)).toMatchObject([{ subject_kind: 'organization' }]);
    const { entries } = await readLog([exports.deletionLog.path]);
    const kinds = entries.filter((entry) => entry.workspaceId === tenant.workspaceId);
    expect(kinds.map(({ kind, confirmed }) => [kind, confirmed])).toEqual([
      ['workspace.deletion_requested', true],
      ['workspace.deleted', true],
    ]);
  });

  it('keeps the organization while another workspace needs it', async () => {
    const second = await secondWorkspace();
    const organization = await organizationOf(second);
    await close();
    expect(await run()).toBe('deleted');
    expect(await organizationOf(second)).toBe(organization);
    expect(await receipts(organization)).toEqual([]);
  });

  it('keeps the account of the person, who can sign in without a workspace', async () => {
    await close();
    await run();
    const me = await exports.call(tenant.auth, 'GET', '/v1/me');
    expect(await me.json()).toMatchObject({ workspaces: [], closedWorkspaces: [] });
  });
});

describe('when it is not time', () => {
  it('touches nothing of an open workspace or one in its 7 days', async () => {
    const id = await addMediaFile(exports, tenant.workspaceId, Buffer.from('x'));
    expect(await run()).toBe('not_due');
    await close(tenant, 167);
    expect(await run()).toBe('not_due');
    const [row] = await exports.query(sql<{ key: string }>`
      select storage_key as key from media_assets where id = ${id}`);
    expect(await exports.store.has(row?.key ?? '')).toBe(true);
  });

  it('waits while publishing is paused', async () => {
    await close();
    await setPaused(true);
    try {
      expect(await run()).toBe('not_due');
      expect(JSON.parse(await finishDeletions(deletionDepsOf(exports)))).toMatchObject({
        deleted: 0,
      });
    } finally {
      await setPaused(false);
    }
    expect(await exists()).toBe(true);
    expect(await run()).toBe('deleted');
  });

  it.each([
    ['another page of files', 'next'],
    ['the next kind of files', null],
  ])('stops before %s when the server is paused or restored meanwhile', async (_what, next) => {
    await addMediaFile(exports, tenant.workspaceId, Buffer.from('x'));
    await close();
    const deps = deletionDepsOf(exports);
    let pages = 0;
    const pausing = {
      removePage: async () => {
        pages++;
        await setPaused(true);
        return next;
      },
    };
    const [asset] = await exports.query(sql<{ key: string }>`
      select storage_key as key from media_assets where workspace_id = ${tenant.workspaceId}`);
    try {
      expect(await finish({ ...deps, files: [pausing, ...deps.files] }, tenant.workspaceId)).toBe(
        'not_due',
      );
    } finally {
      await setPaused(false);
    }
    expect(pages).toBe(1);
    expect(await exports.store.has(asset?.key ?? '')).toBe(true);
    expect(await exists()).toBe(true);
  });

  it('says so for one that is already gone', async () => {
    await close();
    expect(await run()).toBe('deleted');
    expect(await run()).toBe('not_due');
    expect(await receipts(tenant.workspaceId)).toHaveLength(1);
  });
});

describe('ending the channels', () => {
  async function addChannel(): Promise<string> {
    const [row] = await exports.query(sql<{ id: string }>`
      with app as (
        insert into provider_apps (provider, client_id) values ('x_com', ${randomUUID()}) returning id)
      insert into social_accounts
        (workspace_id, provider, provider_app_id, provider_account_id, account_kind, display_name)
      select ${tenant.workspaceId}, 'x_com', id, ${randomUUID()}, 'page', 'Page' from app returning id`);
    return row?.id ?? '';
  }

  const statusOf = async (id: string) =>
    await exports.query(sql<{ status: string; reason: string | null }>`
      select status, status_reason as reason from social_accounts where id = ${id}`);

  const revokesOf = async (id: string) =>
    await exports.query(sql`select 1 from graphile_worker.jobs where key = ${`revoke:${id}`}`);

  it('asks the broker, which records it, and takes the access back at the network', async () => {
    const id = await addChannel();
    await close();
    expect(await run()).toBe('revoking');
    expect(await statusOf(id)).toEqual([{ status: 'disconnected', reason: 'workspace_deleted' }]);
    expect(await revokesOf(id)).toHaveLength(1);
    const audited = await exports.query(sql`
      select actor_kind, surface from audit_events
       where resource_id = ${id} and action = 'channel.disconnected'`);
    expect(audited).toEqual([{ actor_kind: 'system', surface: 'worker' }]);
  });

  it.each(['not_started', 'unknown'] as const)(
    'stops before any file when the broker answers %s, with the revoke queued',
    async (kind) => {
      const id = await addChannel();
      await close();
      const deps = deletionDepsOf(exports);
      const pages: string[] = [];
      const files = [
        {
          removePage: async () => {
            pages.push('page');
            return null;
          },
        },
      ];
      const broker = { call: async () => ({ kind }) as const };
      await expect(finish({ ...deps, broker, files }, tenant.workspaceId)).rejects.toThrow();
      expect(pages).toEqual([]);
      expect(await revokesOf(id)).toHaveLength(1);
      expect(await statusOf(id)).toMatchObject([{ status: 'active' }]);
      expect(await run()).toBe('revoking');
    },
  );

  it('queues each revoke only when its channel is next, and stops at a pause', async () => {
    const ids = [await addChannel(), await addChannel()].sort();
    const [first = '', second = ''] = ids;
    await close();
    const deps = deletionDepsOf(exports);
    const broker: typeof deps.broker = {
      async call(name, input) {
        expect(await revokesOf(second)).toEqual([]);
        const answer = await deps.broker.call(name, input);
        await setPaused(true);
        return answer;
      },
    };
    try {
      expect(await finish({ ...deps, broker }, tenant.workspaceId)).toBe('not_due');
    } finally {
      await setPaused(false);
    }
    expect(await statusOf(first)).toMatchObject([{ status: 'disconnected' }]);
    expect(await statusOf(second)).toMatchObject([{ status: 'active' }]);
    expect(await run()).toBe('revoking');
    expect(await revokesOf(second)).toHaveLength(1);
  });

  it('goes no further when a restore gave the 7 days again meanwhile', async () => {
    const id = await addChannel();
    await close();
    const deps = deletionDepsOf(exports);
    const broker: typeof deps.broker = {
      async call(name, input) {
        await requestedHoursAgo(exports.owner, tenant.workspaceId, 0);
        return await deps.broker.call(name, input);
      },
    };
    expect(await finish({ ...deps, broker }, tenant.workspaceId)).toBe('not_due');
    expect(await statusOf(id)).toMatchObject([{ status: 'active' }]);
  });
});

describe('an undo while the workspace is deleted', () => {
  it('finds nothing to open, and stops nothing', async () => {
    await close();
    const deps = deletionDepsOf(exports);
    const answers: Promise<Response>[] = [];
    const ask = async () => {
      answers.push(exports.call(tenant.auth, 'POST', undoPath(tenant)));
      await vi.waitFor(async () => expect(await lockWaiters(exports.owner)).toBe(2), 10_000);
    };
    const holdRow = (trx: TenantDb) =>
      sql`select from workspaces where id = ${tenant.workspaceId} for update`.execute(trx);
    const log: typeof deps.log = {
      ...deps.log,
      logged: (action) => whileHeld(exports.owner, holdRow, () => deps.log.logged(action), ask),
    };
    expect(await finish({ ...deps, log }, tenant.workspaceId)).toBe('deleted');
    expect((await answers[0])?.status).toBe(404);
    expect(await exists()).toBe(false);
  });
});

describe('a run that dies', () => {
  it('is finished by the next one, after the files and after the audit rows', async () => {
    await fillTenantTables(exports.owner, tenant);
    await close();
    await run();
    await revokedLongAgo();
    const deps = deletionDepsOf(exports);
    const dies = { removePage: () => Promise.reject(new Error('killed')) };
    await expect(
      finish({ ...deps, files: [...deps.files, dies] }, tenant.workspaceId),
    ).rejects.toThrow('killed');
    expect(await exists()).toBe(true);

    const full = { ...deps.log, logged: () => Promise.reject(new Error('disk full')) };
    await expect(finish({ ...deps, log: full }, tenant.workspaceId)).rejects.toThrow('disk full');
    expect((await rowsPerTable(tenant.workspaceId)).audit_events).toBe(0);
    expect(await exists()).toBe(true);

    expect(await run()).toBe('deleted');
    const [receipt] = await receipts(tenant.workspaceId);
    expect(receipt?.counts.audit_rows).toBeGreaterThan(1);
  });

  it('keeps the workspace when the log cannot take the entry', async () => {
    await close();
    const deps = deletionDepsOf(exports);
    const unwritable = {
      ...deps.log,
      logged: <T>(action: (record: () => Promise<void>) => Promise<T>) =>
        action(() => Promise.reject(new Error('disk full'))),
    };
    await expect(finish({ ...deps, log: unwritable }, tenant.workspaceId)).rejects.toThrow(
      'disk full',
    );
    expect(await exists()).toBe(true);
    expect(await receipts(tenant.workspaceId)).toEqual([]);
  });

  it('does not hold up the other workspaces', async () => {
    const other = await exports.tenant(`${tenant.label}-other`);
    await close();
    await close(other);
    const deps = deletionDepsOf(exports);
    const picky = {
      removePage: async (_trx: unknown, id: string) => {
        if (id === tenant.workspaceId) throw new Error('no access');
        return null;
      },
    };
    await expect(finishDeletions({ ...deps, files: [picky] })).rejects.toThrow('"failed":1');
    expect(await exists()).toBe(true);
    expect(await exists(other.workspaceId)).toBe(false);
    expect(JSON.parse(await finishDeletions(deps))).toMatchObject({ deleted: 1, failed: 0 });
  });
});
