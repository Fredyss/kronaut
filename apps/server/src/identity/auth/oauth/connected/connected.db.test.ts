import { decodePublicId, encodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  expectError,
  insertTestGrant,
  loginAs,
  provisionTestWorkspace,
  randomGrantToken,
  requestAs,
} from '../../../../base/http/testing.ts';
import { installJobQueue } from '../../../../infrastructure/jobs/job-queue.ts';
import { agentAuthUrl, type Connection, connectAgent, mcpToolsList } from '../testing.ts';
import { revokeDeadGrants } from './dead-grants.ts';

const CLI = { kind: 'cli' } as const;

let test: TestDatabase;
let root: Database;
let db: Database;
let app: Hono;
let grantKey: Uint8Array;
let workspaceId: string;
let ownerId: string;
const cookies: Record<string, string> = {};

interface Listed {
  readonly id: string;
  readonly clientName: string;
  readonly sponsorId: string;
  readonly sponsorName: string | null;
  readonly scopes: string[];
  readonly resourceScope: string;
  readonly lastUsedAt: string | null;
}

async function listAs(label: string): Promise<Response> {
  return await requestAs(
    app,
    { cookie: cookies[label] ?? '' },
    { method: 'GET', url: agentAuthUrl(workspaceId, '/connected') },
  );
}

async function listed(): Promise<Listed[]> {
  const response = await listAs('owner');
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: Listed[] }).items;
}

function revokeAs(label: string, grantId: string): Promise<Response> {
  return requestAs(
    app,
    { cookie: cookies[label] ?? '' },
    { method: 'POST', url: agentAuthUrl(workspaceId, `/connected/${grantId}/revoke`) },
  );
}

async function grantOf(connection: Connection): Promise<string> {
  const row = await root.withActor(CLI, (trx) =>
    trx
      .selectFrom('access_grants as g')
      .innerJoin('oauth_clients as c', 'c.id', 'g.oauth_client_id')
      .select('g.id')
      .where('c.client_id', '=', connection.clientId)
      .executeTakeFirstOrThrow(),
  );
  return row.id;
}

async function revokedReason(grantId: string): Promise<string | null> {
  const rows = await root.withActor(CLI, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['args_summary', 'actor_kind', 'surface'])
      .where('resource_id', '=', grantId)
      .where('action', '=', 'grant.revoked')
      .execute(),
  );
  expect(rows).toHaveLength(1);
  return JSON.stringify(rows[0]);
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, root);
  db = createDatabase({ connectionString: test.appUrl });
  const instance = createTestInstance({ db });
  app = instance.app;
  grantKey = instance.deps.keys.grant;
  ownerId = await createTestUser(db, 'owner');
  workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-connected');
  cookies.owner = (await loginAs(app, 'owner')).cookie;
  const editorId = await createTestUser(db, 'editor');
  await root.withActor(CLI, (trx) =>
    trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: editorId, role: 'editor' })
      .execute(),
  );
  cookies.editor = (await loginAs(app, 'editor')).cookie;
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('connected agents', () => {
  it('lists a live OAuth grant with its client, sponsor, scopes and last use, and no API keys', async () => {
    await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      insertTestGrant(trx, grantKey, randomGrantToken(), {
        workspaceId,
        sponsorUserId: ownerId,
        scopes: ['posts:read'],
      }),
    );
    const connection = await connectAgent(app, cookies.owner ?? '', workspaceId, ['posts:draft']);
    const grantId = await grantOf(connection);

    const items = await listed();
    const item = items.find((entry) => entry.id === encodePublicId('grant', grantId));
    expect(item).toMatchObject({
      clientName: 'Chat agent',
      sponsorId: encodePublicId('user', ownerId),
      sponsorName: 'owner',
      scopes: ['posts:read', 'posts:draft'],
      resourceScope: 'workspace',
      redirectHost: 'chat.example.test',
      loopback: false,
      verifiedHost: null,
    });
    expect(item?.lastUsedAt).not.toBeNull();
    expect(items.every((entry) => entry.clientName === 'Chat agent')).toBe(true);
  });

  it('is for owners and admins only', async () => {
    await expectError(await listAs('editor'), 403, 'forbidden');
    const connection = await connectAgent(app, cookies.owner ?? '', workspaceId);
    const grantId = encodePublicId('grant', await grantOf(connection));
    await expectError(await revokeAs('editor', grantId), 403, 'forbidden');
  });

  it('revokes the grant and every token it holds, and writes grant.revoked', async () => {
    const connection = await connectAgent(app, cookies.owner ?? '', workspaceId);
    const grantId = await grantOf(connection);
    expect((await mcpToolsList(app, workspaceId, connection.accessToken)).status).toBe(200);

    expect((await revokeAs('owner', encodePublicId('grant', grantId))).status).toBe(204);
    expect((await revokeAs('owner', encodePublicId('grant', grantId))).status).toBe(204);

    expect((await mcpToolsList(app, workspaceId, connection.accessToken)).status).toBe(401);
    const ids = (await listed()).map((entry) => decodePublicId('grant', entry.id));
    expect(ids).not.toContain(grantId);
    expect(await revokedReason(grantId)).toContain('"surface":"ui"');
    const live = await root.withActor(CLI, (trx) =>
      trx
        .selectFrom('grant_tokens')
        .select('id')
        .where('grant_id', '=', grantId)
        .where('revoked_at', 'is', null)
        .execute(),
    );
    expect(live).toEqual([]);
  });

  it('never revokes an API key, and the API key route never revokes an OAuth grant', async () => {
    const keyId = await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      insertTestGrant(trx, grantKey, randomGrantToken(), {
        workspaceId,
        sponsorUserId: ownerId,
        scopes: ['posts:read'],
      }),
    );
    await expectError(await revokeAs('owner', encodePublicId('grant', keyId)), 404, 'not_found');
    const connection = await connectAgent(app, cookies.owner ?? '', workspaceId);
    const grantId = encodePublicId('grant', await grantOf(connection));
    const keysRoute = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/grants/${grantId}/revoke`;
    const viaKeys = await requestAs(
      app,
      { cookie: cookies.owner ?? '' },
      { method: 'POST', url: keysRoute },
    );
    await expectError(viaKeys, 404, 'not_found');
  });
});

describe('dead-grant sweep', () => {
  it('revokes a grant whose refresh family ran out and keeps a live one', async () => {
    const dead = await grantOf(await connectAgent(app, cookies.owner ?? '', workspaceId));
    const live = await grantOf(await connectAgent(app, cookies.owner ?? '', workspaceId));
    const expired = await root.withActor(CLI, (trx) =>
      trx
        .updateTable('grant_tokens')
        .set({ expires_at: sql`now() - interval '1 second'` })
        .where('grant_id', '=', dead)
        .where('kind', '=', 'refresh')
        .executeTakeFirst(),
    );
    expect(Number(expired.numUpdatedRows)).toBe(1);
    expect((await listed()).map((entry) => decodePublicId('grant', entry.id))).not.toContain(dead);

    const detail = JSON.parse(await revokeDeadGrants({ db, logger: pino({ level: 'silent' }) }));
    expect(detail).toMatchObject({ revoked: 1, failed: 0 });

    const states = await root.withActor(CLI, (trx) =>
      trx
        .selectFrom('access_grants')
        .select(['id', 'revoked_at'])
        .where('id', 'in', [dead, live])
        .execute(),
    );
    expect(states.find((row) => row.id === dead)?.revoked_at).not.toBeNull();
    expect(states.find((row) => row.id === live)?.revoked_at).toBeNull();
    const audit = await revokedReason(dead);
    expect(audit).toContain('family_expired');
    expect(audit).toContain('"surface":"worker"');
  });

  it('treats a used refresh token as spent', async () => {
    const grantId = await grantOf(await connectAgent(app, cookies.owner ?? '', workspaceId));
    await root.withActor(CLI, (trx) =>
      trx
        .updateTable('grant_tokens')
        .set({ used_at: sql`now()` })
        .where('grant_id', '=', grantId)
        .where('kind', '=', 'refresh')
        .execute(),
    );
    await revokeDeadGrants({ db, logger: pino({ level: 'silent' }) });
    await revokedReason(grantId);
  });
});
