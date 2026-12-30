import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Auth, expectError } from '../../base/http/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { EXPORTS_PER_DAY } from './requests.ts';
import { runExport } from './run.ts';
import type { ExportRef } from './store.ts';
import { type ExportsDb, startExports, type Tenant } from './testing/setup.ts';
import { zipContent } from './testing/zip.ts';

let test: TestDatabase;
let exports: ExportsDb;
let tenant: Tenant;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
});

afterAll(async () => {
  await exports?.stop();
  await test?.stop();
});

beforeEach(async () => {
  tenant = await exports.tenant(`routes-${++count}`);
});

afterEach(() => {
  exports.clock = null;
});

async function ready(): Promise<ExportRef> {
  const ref = await exports.request(tenant);
  expect(await runExport(exports.deps, ref, { final: false })).toBe('ready');
  return ref;
}

async function list(auth: Auth = tenant.auth): Promise<Record<string, unknown>[]> {
  const response = await exports.call(auth, 'GET', exports.pathOf(tenant));
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: Record<string, unknown>[] }).items;
}

function download(ref: ExportRef, auth: Auth = tenant.auth): Promise<Response> {
  return exports.call(auth, 'GET', `${exports.pathOf(tenant, ref)}/file`);
}

function remove(ref: ExportRef, auth: Auth = tenant.auth): Promise<Response> {
  return exports.call(auth, 'DELETE', exports.pathOf(tenant, ref));
}

function audited(): Promise<{ action: string; actor_id: string; resource_id: string }[]> {
  return exports.query(sql<{ action: string; actor_id: string; resource_id: string }>`
    select action, actor_id, resource_id from audit_events
     where workspace_id = ${tenant.workspaceId} and action like 'workspace.export%'
     order by occurred_at`);
}

function age(ref: ExportRef, days: number): Promise<unknown> {
  return exports.query(sql`
    update workspace_exports set created_at = created_at - make_interval(days => ${days}),
           expires_at = expires_at - make_interval(days => ${days}) where id = ${ref.id}`);
}

describe('an owner', () => {
  it('makes, sees, downloads and deletes an export, each step in the audit log', async () => {
    const asked = await exports.call(tenant.auth, 'POST', exports.pathOf(tenant));
    expect(asked.status).toBe(202);
    const queued = (await asked.json()) as { id: string };
    expect(queued).toMatchObject({
      state: 'queued',
      error: null,
      bytes: null,
      requestedBy: tenant.label,
      finishedAt: null,
      expiresAt: null,
    });
    const id = decodePublicId('workspaceExport', queued.id) ?? '';
    const ref = { workspaceId: tenant.workspaceId, id };
    await runExport(exports.deps, ref, { final: false });

    const [item] = await list();
    expect(item).toMatchObject({ id: queued.id, state: 'ready' });
    const kept = Date.parse(String(item?.expiresAt)) - Date.parse(String(item?.finishedAt));
    expect(kept).toBe(3 * 24 * 60 * 60 * 1000);

    const file = await download(ref);
    expect(file.status).toBe(200);
    expect(file.headers.get('content-type')).toBe('application/zip');
    expect(file.headers.get('cache-control')).toBe('no-store');
    expect(file.headers.get('content-disposition')).toMatch(
      /^attachment; filename="kronaut-export-\d{4}-\d{2}-\d{2}\.zip"$/,
    );
    expect(file.headers.get('content-length')).toBe(String(item?.bytes));
    const zip = Buffer.from(await file.arrayBuffer());
    expect(zip.length).toBe(item?.bytes);
    expect(zipContent(zip).manifest().workspaceId).toBe(tenant.workspaceId);

    expect((await remove(ref)).status).toBe(204);
    expect(await exports.listed()).not.toContain(`${id}.zip`);
    expect(await list()).toMatchObject([{ id: queued.id, state: 'expired' }]);
    const trail = { actor_id: tenant.userId, resource_id: id };
    expect(await audited()).toEqual([
      { action: 'workspace.export_requested', ...trail },
      { action: 'workspace.export_downloaded', ...trail },
      { action: 'workspace.export_deleted', ...trail },
    ]);
  });

  it('gets 409 while an export is being made, also when two ask at once', async () => {
    const ask = () => exports.call(tenant.auth, 'POST', exports.pathOf(tenant));
    const both = await Promise.all([ask(), ask()]);
    expect(both.map(({ status }) => status).sort()).toEqual([202, 409]);
    await expectError(await ask(), 409, 'conflict');
    expect(await list()).toHaveLength(1);
    expect(await audited()).toHaveLength(1);
    const jobs = await exports.query(sql`
      select 1 from graphile_worker._private_jobs
       where payload->>'workspaceId' = ${tenant.workspaceId}`);
    expect(jobs).toHaveLength(1);
  });

  it('gets 429 after 10 exports in a day, and other workspaces do not', async () => {
    const end = () =>
      exports.query(sql`
      update workspace_exports
         set state = 'failed', error_code = 'internal', finished_at = now()
       where workspace_id = ${tenant.workspaceId}`);
    for (let made = 0; made < EXPORTS_PER_DAY; made++) {
      await exports.request(tenant);
      await end();
    }
    const refused = await exports.call(tenant.auth, 'POST', exports.pathOf(tenant));
    await expectError(refused, 429, 'rate_limited');
    expect(await list()).toHaveLength(EXPORTS_PER_DAY);
    await exports.request(await exports.tenant(`routes-${count}-other`));
    await exports.query(sql`
      update rate_buckets set window_start = window_start - interval '1 day'
       where key = ${`endpoint:workspace_export:${tenant.workspaceId}`}`);
    await exports.request(tenant);
  });

  it('asks again after an export has failed', async () => {
    const ref = await exports.request(tenant);
    await runExport({ ...exports.deps, limitMs: 0 }, ref, { final: true });
    expect(await list()).toMatchObject([{ state: 'failed', error: 'timed_out' }]);
    await exports.request(tenant);
    expect((await list()).map(({ state }) => state)).toEqual(['queued', 'failed']);
  });

  it('cannot delete an export that is being made', async () => {
    const ref = await exports.request(tenant);
    await expectError(await remove(ref), 409, 'conflict');
    expect(await list()).toMatchObject([{ state: 'queued' }]);
  });

  it('deletes twice with the same end, and one audit row', async () => {
    const ref = await ready();
    expect((await remove(ref)).status).toBe(204);
    expect((await remove(ref)).status).toBe(204);
    expect((await audited()).map(({ action }) => action)).toEqual([
      'workspace.export_requested',
      'workspace.export_deleted',
    ]);
  });

  it('gets 404 for a file that is not ready, expired or unknown', async () => {
    const ref = await exports.request(tenant);
    await expectError(await download(ref), 404, 'not_found');
    await runExport(exports.deps, ref, { final: false });
    await age(ref, 3);
    await expectError(await download(ref), 404, 'not_found');
    expect(await list()).toMatchObject([{ state: 'expired' }]);
    const unknown = { ...ref, id: '01900000-0000-7000-8000-000000000001' };
    await expectError(await download(unknown), 404, 'not_found');
    await expectError(await remove(unknown), 404, 'not_found');
    expect((await audited()).map(({ action }) => action)).toEqual(['workspace.export_requested']);
  });

  it('gets 404 when the file is gone, and the export then counts as expired', async () => {
    const ref = await ready();
    await exports.files.remove({ exportId: ref.id, runId: null });
    await expectError(await download(ref), 404, 'not_found');
    expect((await exports.row(ref))?.state).toBe('expired');
    expect(await audited()).toHaveLength(1);
  });

  it('sees the exports of the last 30 days', async () => {
    const ref = await ready();
    await age(ref, 29);
    expect(await list()).toHaveLength(1);
    await age(ref, 1);
    expect(await list()).toEqual([]);
  });
});

describe('the password check', () => {
  it('is asked for again after 10 minutes, to make and to download', async () => {
    const ref = await ready();
    const now = Temporal.Now.instant();
    exports.clock = now.add({ minutes: 9 });
    const file = await download(ref);
    expect(file.status).toBe(200);
    await file.body?.cancel();
    exports.clock = now.add({ minutes: 11 });
    const refused = await expectError(await download(ref), 403, 'forbidden');
    expect(JSON.stringify(refused)).toContain('reauth_required');
    await expectError(
      await exports.call(tenant.auth, 'POST', exports.pathOf(tenant)),
      403,
      'forbidden',
    );
    expect(await list()).toHaveLength(1);
    expect((await remove(ref)).status).toBe(204);
  });
});

describe('everyone else', () => {
  it.each(['admin', 'editor', 'contributor', 'viewer', 'client'] as const)(
    'gets 403 on every route as %s',
    async (role) => {
      const ref = await ready();
      const auth = await exports.member(tenant, `${tenant.label}-${role}`, role);
      const path = exports.pathOf(tenant);
      await expectError(await exports.call(auth, 'GET', path), 403, 'forbidden');
      await expectError(await exports.call(auth, 'POST', path), 403, 'forbidden');
      await expectError(await download(ref, auth), 403, 'forbidden');
      await expectError(await remove(ref, auth), 403, 'forbidden');
      expect((await exports.row(ref))?.state).toBe('ready');
    },
  );

  it('is refused with an API key, whatever it may do', async () => {
    const ref = await ready();
    const key = await exports.grant(tenant, ['audit:read', 'media:read', 'posts:read']);
    const path = exports.pathOf(tenant);
    const answers = await Promise.all([
      exports.call(key, 'GET', path),
      exports.call(key, 'POST', path),
      download(ref, key),
      remove(ref, key),
    ]);
    for (const { status } of answers) expect([401, 403]).toContain(status);
    expect((await exports.row(ref))?.state).toBe('ready');
  });

  it('loses the download together with the owner role', async () => {
    const ref = await exports.request(tenant);
    await exports.member(tenant, `${tenant.label}-second`, 'owner');
    await exports.query(sql`
      update memberships set role = 'admin'
       where workspace_id = ${tenant.workspaceId} and user_id = ${tenant.userId}`);
    expect(await runExport(exports.deps, ref, { final: false })).toBe('ready');
    await expectError(await download(ref), 403, 'forbidden');
  });

  it.each([
    [
      'the owner role',
      403,
      'forbidden',
      (userId: string) => sql`update memberships set role = 'viewer' where user_id = ${userId}`,
    ],
    [
      'the session',
      401,
      'unauthenticated',
      (userId: string) => sql`delete from sessions where user_id = ${userId}`,
    ],
  ])('hands out no file when %s ends while the download waits', async (_, status, code, end) => {
    const ref = await ready();
    await exports.member(tenant, `${tenant.label}-second`, 'owner');
    const answer = await whileHeld(
      exports.owner,
      (trx) => end(tenant.userId).execute(trx),
      () => download(ref),
    );
    await expectError(answer, status, code);
    expect((await audited()).map(({ action }) => action)).toEqual(['workspace.export_requested']);
  });
});
