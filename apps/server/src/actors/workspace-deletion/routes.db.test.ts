import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Auth, expectError } from '../../base/http/testing.ts';
import { readLog } from '../../infrastructure/deletion-log/read.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { type ExportsDb, startExports, type Tenant } from '../workspace-export/testing/setup.ts';
import { requestedHoursAgo, undoPath, workspacePath } from './testing.ts';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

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
  tenant = await exports.tenant(`deletion-${++count}`);
});

afterEach(() => {
  exports.clock = null;
});

function close(auth: Auth = tenant.auth, name = tenant.label): Promise<Response> {
  return exports.call(auth, 'POST', workspacePath(tenant, '/deletion'), { name });
}

function undo(auth: Auth = tenant.auth): Promise<Response> {
  return exports.call(auth, 'POST', undoPath(tenant));
}

async function closed(): Promise<void> {
  expect((await close()).status).toBe(200);
}

async function me(auth: Auth = tenant.auth) {
  const response = await exports.call(auth, 'GET', '/v1/me');
  expect(response.status).toBe(200);
  return (await response.json()) as {
    workspaces: { id: string }[];
    closedWorkspaces: { id: string; name: string; deleteAfter: string }[];
  };
}

async function requestedAt(): Promise<Date | null> {
  const [row] = await exports.query(sql<{ at: Date | null }>`
    select deletion_requested_at as at from workspaces where id = ${tenant.workspaceId}`);
  return row?.at ?? null;
}

function trail(): Promise<{ action: string; actor_id: string | null }[]> {
  return exports.query(sql<{ action: string; actor_id: string | null }>`
    select action, actor_id from audit_events
     where workspace_id = ${tenant.workspaceId} and action like 'workspace.deletion%'
     order by occurred_at`);
}

async function logged(): Promise<string[]> {
  const { entries } = await readLog([exports.deletionLog.path]);
  return entries.filter((e) => e.workspaceId === tenant.workspaceId).map((e) => e.kind);
}

describe('an owner', () => {
  it('closes the workspace, finds it on their account and opens it again', async () => {
    const answer = await close();
    expect(answer.status).toBe(200);
    const { deleteAfter } = (await answer.json()) as { deleteAfter: string };
    const requested = await requestedAt();
    expect(Date.parse(deleteAfter) - (requested?.getTime() ?? 0)).toBe(WEEK_MS);

    const id = encodePublicId('workspace', tenant.workspaceId);
    expect(await me()).toMatchObject({
      workspaces: [],
      closedWorkspaces: [{ id, name: tenant.label, deleteAfter }],
    });
    await expectError(
      await exports.call(tenant.auth, 'GET', workspacePath(tenant, '/exports')),
      404,
      'not_found',
    );

    const undone = await undo();
    expect(undone.status).toBe(200);
    expect(await undone.json()).toEqual({ canceledPosts: 0, evergreenPosts: 0 });
    expect(await me()).toMatchObject({ workspaces: [{ id }], closedWorkspaces: [] });
    const actor_id = tenant.userId;
    expect(await trail()).toEqual([
      { action: 'workspace.deletion_requested', actor_id },
      { action: 'workspace.deletion_undone', actor_id },
    ]);
    expect(await logged()).toEqual(['workspace.deletion_requested', 'workspace.deletion_undone']);
  });

  it('repeats the name, in whatever form the keyboard gives it', async () => {
    await exports.query(sql`
      update workspaces set name = ${' Kaviareň '} where id = ${tenant.workspaceId}`);
    await expectError(await close(tenant.auth, 'Kaviaren'), 422, 'unprocessable');
    expect(await requestedAt()).toBeNull();
    expect((await close(tenant.auth, 'Kaviareň'.normalize('NFD'))).status).toBe(200);
  });

  it('gets 404 for a second request, and for an undo of an open workspace', async () => {
    await expectError(await undo(), 404, 'not_found');
    await closed();
    const first = await requestedAt();
    await expectError(await close(), 404, 'not_found');
    expect(await requestedAt()).toEqual(first);
  });

  it('is not let through twice when two requests come at once', async () => {
    const both = await Promise.all([close(), close()]);
    expect(both.map(({ status }) => status).sort()).toEqual([200, 404]);
    expect(await trail()).toHaveLength(1);
    expect(await logged()).toHaveLength(1);
  });

  it('waits for an export that is being made', async () => {
    await exports.request(tenant);
    await expectError(await close(), 409, 'conflict');
    expect(await requestedAt()).toBeNull();
    expect(await logged()).toEqual([]);
  });

  it('cannot start an export while the workspace closes', async () => {
    const ask = exports.call(tenant.auth, 'POST', exports.pathOf(tenant));
    const [asked, gone] = await Promise.all([ask, close()]);
    expect([
      [202, 409],
      [404, 200],
    ]).toContainEqual([asked.status, gone.status]);
  });

  it('can undo for 7 days and not longer', async () => {
    await closed();
    await requestedHoursAgo(exports.owner, tenant.workspaceId, 168);
    const { message } = await expectError(await undo(), 409, 'conflict');
    expect(message).toContain('7 days');
    expect(await requestedAt()).not.toBeNull();
    expect(await logged()).toEqual(['workspace.deletion_requested']);
    await requestedHoursAgo(exports.owner, tenant.workspaceId, 167);
    expect((await undo()).status).toBe(200);
  });

  it('confirms the password again after 10 minutes, to delete and to undo', async () => {
    const now = Temporal.Now.instant();
    exports.clock = now.add({ minutes: 11 });
    const refused = await expectError(await close(), 403, 'forbidden');
    expect(JSON.stringify(refused)).toContain('reauth_required');
    expect(await requestedAt()).toBeNull();
    exports.clock = now.add({ minutes: 9 });
    await closed();
    exports.clock = now.add({ minutes: 11 });
    const late = await expectError(await undo(), 403, 'forbidden');
    expect(JSON.stringify(late)).toContain('reauth_required');
    expect(await requestedAt()).not.toBeNull();
  });
});

describe('a session that ends while its request waits', () => {
  const endSessions = (trx: TenantDb) =>
    sql`delete from sessions where user_id = ${tenant.userId}`.execute(trx);

  it('does not close the workspace', async () => {
    const answer = await whileHeld(exports.owner, endSessions, () => close());
    await expectError(answer, 401, 'unauthenticated');
    expect(await requestedAt()).toBeNull();
    expect(await logged()).toEqual([]);
  });

  it('does not open it again', async () => {
    await closed();
    const answer = await whileHeld(exports.owner, endSessions, () => undo());
    await expectError(answer, 401, 'unauthenticated');
    expect(await requestedAt()).not.toBeNull();
    expect(await logged()).toEqual(['workspace.deletion_requested']);
  });

  it('neither for an owner who is made an admin meanwhile', async () => {
    await closed();
    const demote = (trx: TenantDb) =>
      sql`update memberships set role = 'admin' where workspace_id = ${tenant.workspaceId}`.execute(
        trx,
      );
    await expectError(await whileHeld(exports.owner, demote, () => undo()), 404, 'not_found');
    expect(await requestedAt()).not.toBeNull();
  });
});

describe('everyone else', () => {
  it.each(['admin', 'editor', 'contributor', 'viewer', 'client'] as const)(
    'can neither delete, undo nor see it as %s, and is out once it is closed',
    async (role) => {
      const auth = await exports.member(tenant, `${tenant.label}-${role}`, role);
      await expectError(await close(auth), 403, 'forbidden');
      expect(await requestedAt()).toBeNull();
      await closed();
      await expectError(await undo(auth), 404, 'not_found');
      expect(await me(auth)).toMatchObject({ workspaces: [], closedWorkspaces: [] });
      expect(await requestedAt()).not.toBeNull();
    },
  );

  it('gets 404 for the workspace of somebody else', async () => {
    const stranger = await exports.tenant(`${tenant.label}-stranger`);
    await expectError(await close(stranger.auth), 404, 'not_found');
    await closed();
    await expectError(await undo(stranger.auth), 404, 'not_found');
    expect((await me(stranger.auth)).closedWorkspaces).toEqual([]);
  });

  it('is refused with an API key, and the key ends with the workspace', async () => {
    const key = await exports.grant(tenant, ['audit:read', 'posts:read']);
    const posts = workspacePath(tenant, '/posts?unscheduled=true');
    expect((await exports.call(key, 'GET', posts)).status).toBe(200);
    expect([401, 403]).toContain((await close(key)).status);
    expect(await requestedAt()).toBeNull();
    await closed();
    expect([401, 403]).toContain((await undo(key)).status);
    await expectError(await exports.call(key, 'GET', posts), 404, 'not_found');
  });
});
