import { randomBytes } from 'node:crypto';
import { encodePublicId, type Role } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deriveHttpKeys } from '../../base/http/pipeline/kernel.ts';
import {
  type Auth,
  BASE,
  createTestInstance,
  createTestUser,
  expectError,
  insertTestGrant,
  loginAs,
  provisionTestWorkspace,
  randomGrantToken,
  requestAs,
} from '../../base/http/testing.ts';
import { AI_COMPANY, DATA_KINDS, DATA_VERSION } from './data-list.ts';
import { fakeAssistant } from './testing/fake-model.ts';

const CLI = { kind: 'cli' } as const;
const CURRENT = { on: true, company: AI_COMPANY, dataVersion: DATA_VERSION };
const MEMBERS = ['admin', 'editor', 'contributor', 'viewer', 'client'] as const;

interface Status {
  readonly configured: boolean;
  readonly on: boolean;
  readonly mayAsk: boolean;
  readonly enabledAt: string | null;
}

let test: TestDatabase;
let db: Database;
let root: Database;
let configured: Hono;
let unconfigured: Hono;
let workspaceId: string;
let otherId: string;
const ids: Record<string, string> = {};
const auths: Record<string, Auth> = {};
const agent = randomGrantToken();
const signedIn = randomGrantToken();

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  root = createDatabase({ connectionString: test.ownerUrl });
  const keys = deriveHttpKeys(randomBytes(32));
  configured = createTestInstance({ db, keys, assistant: fakeAssistant() }).app;
  unconfigured = createTestInstance({ db, keys }).app;
  for (const label of ['owner', 'restricted', ...MEMBERS]) {
    ids[label] = await createTestUser(db, label);
    auths[label] = await loginAs(configured, label);
  }
  workspaceId = await provisionTestWorkspace(db, ids.owner ?? '', 'ws-assistant');
  otherId = await provisionTestWorkspace(db, ids.owner ?? '', 'ws-assistant-other');
  const member = (label: string, role: Role, resource_scope: string) => ({
    workspace_id: workspaceId,
    user_id: ids[label] ?? '',
    role,
    resource_scope,
  });
  await root.withActor(CLI, async (trx) => {
    await trx
      .insertInto('memberships')
      .values([
        ...MEMBERS.map((role) => member(role, role, 'workspace')),
        member('restricted', 'editor', 'restricted'),
      ])
      .execute();
    const brand = await trx
      .insertInto('brands')
      .values({ workspace_id: workspaceId, name: 'Brand', slug: 'brand' })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .insertInto('access_scopes')
      .values({
        workspace_id: workspaceId,
        user_id: ids.restricted ?? '',
        brand_id: brand.id,
      })
      .execute();
    const grant = {
      workspaceId,
      sponsorUserId: ids.owner ?? '',
      scopes: ['channels:read', 'ai:generate'],
    };
    await insertTestGrant(trx, keys.grant, agent, grant);
    await insertTestGrant(trx, keys.grant, signedIn, { ...grant, signedIn: true });
  });
});

afterAll(async () => {
  await db?.destroy();
  await root?.destroy();
  await test?.stop();
});

beforeEach(async () => {
  await root.withActor(CLI, async (trx) => {
    await trx.deleteFrom('assistant_settings').execute();
    await trx.deleteFrom('audit_events').where('action', 'like', 'assistant.%').execute();
  });
});

function as(label: string): Auth {
  const auth = auths[label];
  if (auth === undefined) throw new Error(`nobody is called ${label}`);
  return auth;
}

function url(id: string = workspaceId) {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', id)}/assistant`;
}

async function status(label = 'owner', app = configured, id = workspaceId): Promise<Status> {
  const response = await requestAs(app, as(label), { method: 'GET', url: url(id) });
  expect(response.status).toBe(200);
  return (await response.json()) as Status;
}

function put(body: unknown, auth: Auth = as('owner'), app = configured) {
  return requestAs(app, auth, { method: 'PUT', url: url(), body });
}

async function turnOn(label = 'owner'): Promise<Status> {
  const response = await put(CURRENT, as(label));
  expect(response.status).toBe(200);
  return (await response.json()) as Status;
}

async function stale(change: { company?: string; data_version?: number }) {
  const result = await root.withActor(CLI, (trx) =>
    trx
      .updateTable('assistant_settings')
      .set(change)
      .where('workspace_id', '=', workspaceId)
      .executeTakeFirstOrThrow(),
  );
  expect(result.numUpdatedRows).toBe(1n);
}

function audits() {
  return root.withActor(CLI, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'actor_id', 'resource_kind', 'resource_id', 'args_summary'])
      .where('action', 'like', 'assistant.%')
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
}

function stored() {
  return root.withActor(CLI, (trx) =>
    trx.selectFrom('assistant_settings').selectAll().executeTakeFirst(),
  );
}

describe('GET /assistant', () => {
  it('is off without an opt-in, and lists what would be sent and to whom', async () => {
    expect(await status()).toEqual({
      configured: true,
      on: false,
      mayAsk: true,
      company: AI_COMPANY,
      kinds: [...DATA_KINDS],
      dataVersion: DATA_VERSION,
      enabledAt: null,
    });
  });

  it('is off on a server without a key or a model, also with an opt-in', async () => {
    await turnOn();
    expect(await status('owner', unconfigured)).toMatchObject({ configured: false, on: false });
  });

  it('answers a restricted editor like everyone else', async () => {
    await turnOn();
    expect(await status('restricted')).toEqual(await status('editor'));
    expect(await status('restricted')).toMatchObject({ on: true, mayAsk: true });
  });

  it('says who may ask by role', async () => {
    const may = await Promise.all(
      MEMBERS.map(async (role) => [role, (await status(role)).mayAsk] as const),
    );
    expect(Object.fromEntries(may)).toEqual({
      admin: true,
      editor: true,
      contributor: true,
      viewer: false,
      client: false,
    });
  });

  it('TEN-01: keeps the opt-in of one workspace out of another', async () => {
    await turnOn();
    expect(await status('owner', configured, otherId)).toMatchObject({
      on: false,
      enabledAt: null,
    });
    const foreign = await requestAs(configured, as('admin'), { method: 'GET', url: url(otherId) });
    expect([403, 404]).toContain(foreign.status);
  });

  it('AI-01: refuses an API key and a signed-in agent that hold ai:generate', async () => {
    for (const bearer of [agent, signedIn]) {
      const read = await requestAs(configured, { bearer }, { method: 'GET', url: url() });
      expect(read.status).toBe(401);
    }
  });
});

describe('PUT /assistant', () => {
  it('lets an owner and an admin turn it on, and records who agreed to what', async () => {
    const on = await turnOn('admin');
    expect(on).toMatchObject({ on: true, enabledAt: expect.any(String) });
    expect(await stored()).toMatchObject({
      company: AI_COMPANY,
      data_version: DATA_VERSION,
      enabled_by_user_id: ids.admin,
    });
    expect(await audits()).toEqual([
      {
        action: 'assistant.enabled',
        actor_id: ids.admin,
        resource_kind: 'assistant',
        resource_id: workspaceId,
        args_summary: { company: AI_COMPANY, data_version: DATA_VERSION },
      },
    ]);
  });

  it('changes nothing when it is already on', async () => {
    const first = await turnOn('admin');
    expect(await turnOn('owner')).toEqual(first);
    expect(await stored()).toMatchObject({ enabled_by_user_id: ids.admin });
    expect(await audits()).toHaveLength(1);
  });

  it('refuses everyone else, an API key and a signed-in agent, in both directions', async () => {
    await turnOn();
    for (const body of [CURRENT, { on: false }]) {
      for (const label of ['editor', 'restricted', 'contributor', 'viewer', 'client']) {
        await expectError(await put(body, as(label)), 403, 'forbidden');
      }
      for (const bearer of [agent, signedIn]) {
        expect((await put(body, { bearer })).status).toBe(401);
      }
    }
    expect(await status()).toMatchObject({ on: true });
    expect(await audits()).toHaveLength(1);
  });

  it('refuses a page that shows an older or newer list, or another company', async () => {
    for (const body of [
      { ...CURRENT, dataVersion: DATA_VERSION + 1 },
      { ...CURRENT, company: 'someone_else' },
    ]) {
      await expectError(await put(body), 409, 'conflict');
    }
    expect((await put({ on: true })).status).toBe(400);
    expect(await stored()).toBeUndefined();
  });

  it('refuses to turn on without a key or a model, and still turns off', async () => {
    const error = await expectError(
      await put(CURRENT, as('owner'), unconfigured),
      422,
      'unprocessable',
    );
    expect(error.details).toEqual([{ path: 'body.on', code: 'not_configured' }]);
    await turnOn();
    expect((await put({ on: false }, as('owner'), unconfigured)).status).toBe(200);
    expect(await stored()).toBeUndefined();
  });

  it('turns off once, and records what had been agreed to', async () => {
    await turnOn();
    const off = await put({ on: false });
    expect(await off.json()).toMatchObject({ on: false, enabledAt: null });
    expect((await put({ on: false })).status).toBe(200);
    expect((await audits()).map(({ action }) => action)).toEqual([
      'assistant.enabled',
      'assistant.disabled',
    ]);
  });
});

describe('an opt-in to an older company or data list', () => {
  it.each([
    ['company', { company: 'former_company' }],
    ['data list', { data_version: DATA_VERSION + 1 }],
  ])('is off after a change of the %s until someone confirms again', async (_what, change) => {
    const before = await turnOn('admin');
    await stale(change);
    expect(await status()).toMatchObject({ on: false, enabledAt: before.enabledAt });
    const again = await turnOn('owner');
    expect(again.on).toBe(true);
    expect(again.enabledAt).not.toBe(before.enabledAt);
    expect(await stored()).toMatchObject({ enabled_by_user_id: ids.owner });
    expect(await audits()).toHaveLength(2);
  });
});

describe('asking on a server without a key or a model', () => {
  it.each([
    ['proposals', { brief: 'A brief', channelIds: ['any'], mediaIds: [], posts: 1 }],
    ['rewrites', { text: 'A text', writtenForChannelIds: ['any'], channelId: 'any' }],
  ])('answers assistant_off, also with an opt-in: %s', async (path, body) => {
    await turnOn();
    const request = { method: 'POST', url: `${url()}/${path}`, body } as const;
    const response = await requestAs(unconfigured, as('owner'), request);
    const error = await expectError(response, 422, 'unprocessable');
    expect(error.details).toEqual([{ path: 'workspace', code: 'assistant_off' }]);
  });
});
