import { encodePublicId } from '@kronaut/core';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { lockWaiters, whileHeld } from '../../../testing/lock-wait.ts';
import { bindWriter } from '../caller/bind-writer.ts';
import { stopWrites } from '../caller/write-lock.ts';
import type { SessionInfo } from '../request.ts';
import {
  BASE,
  createTestInstance,
  createTestUser,
  expectError,
  loginAs,
  provisionTestWorkspace,
  requestAs,
} from '../testing.ts';

const CLI = { kind: 'cli' } as const;

let test: TestDatabase;
let root: Database;
let db: Database;
let app: Hono;
let workspaceId: string;
let adminId: string;
let cookie: string;

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  app = createTestInstance({ db }).app;
  workspaceId = await provisionTestWorkspace(db, await createTestUser(db, 'owner'), 'ws-recheck');
  adminId = await createTestUser(db, 'admin');
});

beforeEach(async () => {
  await root.withActor(CLI, async (trx) => {
    await trx.deleteFrom('memberships').where('user_id', '=', adminId).execute();
    await trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: adminId, role: 'admin' })
      .execute();
  });
  cookie = (await loginAs(app, 'admin')).cookie;
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

function createBrand(name: string) {
  const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/brands`;
  return requestAs(app, { cookie }, { method: 'POST', url, body: { name } });
}

function brands(name: string) {
  return root.withActor(CLI, (trx) =>
    trx.selectFrom('brands').select('id').where('name', '=', name).execute(),
  );
}

async function session(trx: TenantDb): Promise<SessionInfo> {
  const { id } = await trx
    .selectFrom('sessions')
    .select('id')
    .where('user_id', '=', adminId)
    .orderBy('created_at', 'desc')
    .limit(1)
    .executeTakeFirstOrThrow();
  const reauthenticatedAt = Temporal.Now.instant();
  return { sessionId: id, userId: adminId, reauthenticatedAt, openedWith: 'password' };
}

function demote(trx: TenantDb) {
  return sql`update memberships set role = 'viewer' where user_id = ${adminId}`.execute(trx);
}

describe('AUTHZ-06 a write of a person whose rights end while it waits', () => {
  it.each([
    ['demoted', demote, 403, 'forbidden'],
    [
      'removed',
      (trx: TenantDb) => sql`delete from memberships where user_id = ${adminId}`.execute(trx),
      404,
      'not_found',
    ],
    [
      'restricted',
      (trx: TenantDb) =>
        sql`update memberships set resource_scope = 'restricted' where user_id = ${adminId}`.execute(
          trx,
        ),
      403,
      'forbidden',
    ],
    [
      'signed out',
      (trx: TenantDb) => sql`delete from sessions where user_id = ${adminId}`.execute(trx),
      401,
      'unauthenticated',
    ],
  ] as const)('is refused once they are %s', async (what, end, status, code) => {
    const answer = await whileHeld(root, end, () => createBrand(what));
    await expectError(answer, status, code);
    expect(await brands(what)).toEqual([]);
  });

  it('is saved while nothing changed', async () => {
    expect((await createBrand('kept')).status).toBe(201);
    expect(await brands('kept')).toHaveLength(1);
  });
});

describe('AUTHZ-06 a stream of writes', () => {
  // The first write runs, the change waits for it, and the second write arrives after the change.
  async function between(change: () => Promise<unknown>): Promise<Response> {
    const waiting = (count: number) =>
      expect.poll(() => lockWaiters(root), { timeout: 10_000, interval: 25 }).toBe(count);
    const [changed, second] = await db.withTenant(
      workspaceId,
      { kind: 'user', id: adminId },
      async (trx) => {
        await bindWriter(trx, workspaceId, await session(trx));
        const started = [change()];
        await waiting(1);
        const next = [createBrand('second')];
        await waiting(2);
        return [started, next] as const;
      },
    );
    await Promise.all(changed);
    const [answer] = await Promise.all(second);
    if (answer === undefined) throw new Error('no answer');
    return answer;
  }

  it('lets a sign-out in before the next write', async () => {
    const signOut = () =>
      requestAs(app, { cookie }, { method: 'POST', url: `${BASE}/v1/auth/logout` });
    await expectError(await between(signOut), 401, 'unauthenticated');
    expect(await brands('second')).toEqual([]);
  });

  it('lets a role change that takes the same lock in before the next write', async () => {
    const change = () =>
      root.withActor(CLI, async (trx) => {
        await stopWrites(trx, adminId);
        await demote(trx);
      });
    await expectError(await between(change), 403, 'forbidden');
    expect(await brands('second')).toEqual([]);
  });

  it('runs beside each other, so a slow one holds up no other', async () => {
    const answer = await db.withTenant(workspaceId, { kind: 'user', id: adminId }, async (trx) => {
      await bindWriter(trx, workspaceId, await session(trx));
      return await createBrand('beside');
    });
    expect(answer.status).toBe(201);
  });
});
