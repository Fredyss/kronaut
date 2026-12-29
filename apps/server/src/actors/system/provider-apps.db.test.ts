import { randomBytes } from 'node:crypto';
import { encodePublicId, GRANTABLE_SCOPES } from '@kronaut/core';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import type { Hono } from 'hono';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpApp } from '../../base/http/pipeline/kernel.ts';
import {
  type Auth,
  BASE,
  createTestInstance,
  createTestUser,
  errorOf,
  insertTestGrant,
  loginAs,
  provisionTestWorkspace,
  randomGrantToken,
  requestAs,
  type TestInstance,
} from '../../base/http/testing.ts';
import { createProviderRegistry, type ProviderRegistry } from '../../base/providers/providers.ts';
import {
  registerCommandLine,
  removeCommandLine,
  replaceSecretCommandLine,
} from '../../base/providers/registration.ts';
import { fakeProvider } from '../../steps/publish/testing.ts';
import { registerSecretApp } from '../cli/provider-apps.ts';
import { NOT_INSTANCE_ADMIN } from './instance-admin.ts';
import { systemProviderAppRoutes } from './provider-app-routes.ts';

const CLI: Actor = { kind: 'cli' };
const X = 'x_com';
const SUB = 'https://kronaut.example.test/sub/';
const INSTANCE_ADMINS = ['owner@example.test'];
const CANARY_CLIENT_ID = 'CANARY_CLIENT_ID_1';
const CANARY_SECRET = 'CANARY_SECRET_1';
const REGISTRY_IDS = ['instagram', X, 'bluesky', 'discord_bot', 'mastodon'];

interface EntryDto {
  readonly provider: string;
  readonly instanceApp: string;
  readonly workspaceApps: boolean;
  readonly callbackUrl: string | null;
  readonly deauthorizeUrl: string | null;
  readonly deletionUrl: string | null;
  readonly scopes: string[] | null;
  readonly setupCaveats: { kind: string; checked: string }[];
  readonly command: string;
  readonly signingKeyReady: boolean;
  readonly replaceSecretCommand: string | null;
  readonly removeCommand: string;
}

interface ProviderAppsDto {
  readonly providers: EntryDto[];
}

const outbound: string[] = [];
const http: HttpClient = {
  request(input) {
    outbound.push(String(input));
    throw new Error(`unexpected outbound call to ${String(input)}`);
  },
  fetch(input) {
    outbound.push(String(input));
    throw new Error(`unexpected outbound fetch to ${String(input)}`);
  },
};

let test: TestDatabase;
let db: Database;
let owner: Database;
let operator: Database;
let instance: TestInstance;
let providers: ProviderRegistry;
let workspaceId: string;
let otherWorkspaceId: string;
let ownerAuth: Auth;
let adminAuth: Auth;
let editorAuth: Auth;
let otherOwnerAuth: Auth;
let grantAuth: Auth;

function registry(ids: readonly string[]): ProviderRegistry {
  const fake = fakeProvider();
  const real = (entry: { readonly id: string }) => ids.includes(entry.id);
  return createProviderRegistry(
    [...manifests.filter(real), fake.manifest],
    [...runtimes.filter(real), fake.runtime],
    () => http,
  );
}

function path(workspace: string, route = 'system/provider-apps'): string {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', workspace)}/${route}`;
}

function read(auth: Auth, app: Hono = instance.app, workspace = workspaceId): Promise<Response> {
  return requestAs(app, auth, { method: 'GET', url: path(workspace) });
}

async function body(app: Hono = instance.app): Promise<ProviderAppsDto> {
  const response = await read(ownerAuth, app);
  expect(response.status).toBe(200);
  return (await response.json()) as ProviderAppsDto;
}

async function entry(provider: string): Promise<EntryDto | undefined> {
  return (await body()).providers.find((e) => e.provider === provider);
}

function routesFor(registryOf: ProviderRegistry, publicBaseUrl: string): Hono {
  const routes = systemProviderAppRoutes({
    providers: registryOf,
    instanceAdmins: INSTANCE_ADMINS,
    publicBaseUrl,
  });
  return createHttpApp({ ...instance.deps, publicBaseUrl }, routes);
}

async function member(label: string, role: 'admin' | 'editor'): Promise<Auth> {
  const id = await createTestUser(db, label);
  await owner.withActor(CLI, (trx) =>
    trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: id, role, can_approve: false })
      .execute(),
  );
  return await loginAs(instance.app, label);
}

async function instanceRow(
  clientId: string,
  status: 'active' | 'misconfigured' | 'disabled',
  instanceHost = '',
  provider = X,
): Promise<void> {
  await operator.withActor(CLI, (trx) =>
    trx
      .insertInto('provider_apps')
      .values({ provider, client_id: clientId, status, instance_host: instanceHost })
      .execute(),
  );
}

async function workspaceRow(clientId: string): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .insertInto('provider_apps')
      .values({ provider: X, client_id: clientId, workspace_id: workspaceId, status: 'active' })
      .execute(),
  );
}

function appRows() {
  return owner.withActor(CLI, (trx) =>
    trx.selectFrom('provider_apps').select(['id', 'status', 'updated_at']).orderBy('id').execute(),
  );
}

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  owner = createDatabase({ connectionString: test.ownerUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  providers = registry(REGISTRY_IDS);
  instance = createTestInstance({ db, providers, instanceAdmins: INSTANCE_ADMINS });
  const ownerId = await createTestUser(db, 'owner');
  workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-provider-apps');
  const otherId = await createTestUser(db, 'other');
  otherWorkspaceId = await provisionTestWorkspace(db, otherId, 'ws-provider-apps-other');
  ownerAuth = await loginAs(instance.app, 'owner');
  otherOwnerAuth = await loginAs(instance.app, 'other');
  adminAuth = await member('admin', 'admin');
  editorAuth = await member('editor', 'editor');
  const token = randomGrantToken();
  await owner.withActor(CLI, (trx) =>
    insertTestGrant(trx, instance.deps.keys.grant, token, {
      workspaceId,
      sponsorUserId: ownerId,
      scopes: GRANTABLE_SCOPES,
    }),
  );
  grantAuth = { bearer: token };
});

afterAll(async () => {
  await operator?.destroy();
  await owner?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('system.provider_apps gate', () => {
  it('answers 200 for an owner listed in KRONAUT_INSTANCE_ADMINS', async () => {
    expect((await read(ownerAuth)).status).toBe(200);
  });

  it('refuses an admin not listed with the system.status message', async () => {
    const response = await read(adminAuth);
    expect(response.status).toBe(403);
    expect((await errorOf(response)).message).toBe(NOT_INSTANCE_ADMIN);
    const status = await requestAs(instance.app, adminAuth, {
      method: 'GET',
      url: path(workspaceId, 'system'),
    });
    expect(status.status).toBe(403);
    expect((await errorOf(status)).message).toBe(NOT_INSTANCE_ADMIN);
  });

  it('refuses an owner of their own workspace who is not listed', async () => {
    const response = await read(otherOwnerAuth, instance.app, otherWorkspaceId);
    expect(response.status).toBe(403);
    expect((await errorOf(response)).message).toBe(NOT_INSTANCE_ADMIN);
  });

  it('refuses an editor', async () => {
    expect((await read(editorAuth)).status).toBe(403);
  });

  it('refuses an API key holding every grantable scope', async () => {
    expect((await read(grantAuth)).status).toBe(401);
  });

  it('refuses a request without a session', async () => {
    const response = await instance.app.request(path(workspaceId), { method: 'GET' });
    expect(response.status).toBe(401);
  });
});

describe('system.provider_apps entries', () => {
  it('lists the providers with a registration shape, sorted by id', async () => {
    const { providers: entries } = await body();
    expect(entries.map((e) => e.provider)).toEqual(['bluesky', 'discord_bot', 'instagram', X]);
    expect(Object.fromEntries(entries.map((e) => [e.provider, e.workspaceApps]))).toEqual({
      bluesky: false,
      discord_bot: false,
      instagram: false,
      [X]: true,
    });
  });

  it('carries the instagram callback, scopes, caveats and command', async () => {
    const instagram = await entry('instagram');
    expect(instagram).toMatchObject({
      callbackUrl: 'https://kronaut.example.test/v1/oauth/instagram/callback',
      deauthorizeUrl: 'https://kronaut.example.test/v1/meta/instagram/deauthorize',
      deletionUrl: 'https://kronaut.example.test/v1/meta/instagram/deletion',
      scopes: [
        'instagram_business_basic',
        'instagram_business_content_publish',
        'instagram_business_manage_comments',
        'instagram_business_manage_insights',
      ],
      setupCaveats: [
        { kind: 'login_availability', checked: '2026-12-29' },
        { kind: 'app_review', checked: '2026-10-23' },
        { kind: 'business_verification', checked: '2026-10-23' },
      ],
      command: registerCommandLine('instagram'),
      replaceSecretCommand: replaceSecretCommandLine('instagram'),
      removeCommand: removeCommandLine('instagram'),
    });
    expect(instagram?.command).toEqual(expect.any(String));
  });

  it('gives bluesky its scopes, no caveats and no callback to register', async () => {
    expect(await entry('bluesky')).toMatchObject({
      callbackUrl: null,
      deauthorizeUrl: null,
      deletionUrl: null,
      scopes: ['atproto', 'transition:generic'],
      setupCaveats: [],
      command: registerCommandLine('bluesky'),
      replaceSecretCommand: null,
    });
  });

  it('carries the pinterest scopes and its trial access caveat', async () => {
    const { providers: entries } = await body(routesFor(registry(['pinterest']), BASE));
    expect(entries.find((e) => e.provider === 'pinterest')).toMatchObject({
      scopes: ['boards:read', 'boards:write', 'pins:read', 'pins:write', 'user_accounts:read'],
      setupCaveats: [{ kind: 'trial_access', checked: '2026-11-30' }],
      command: registerCommandLine('pinterest'),
    });
  });

  it('keeps the root callbacks for a sub-path public base URL', async () => {
    const { providers: entries } = await body(routesFor(providers, SUB));
    expect(entries.find((e) => e.provider === 'instagram')).toMatchObject({
      callbackUrl: 'https://kronaut.example.test/v1/oauth/instagram/callback',
      deauthorizeUrl: 'https://kronaut.example.test/v1/meta/instagram/deauthorize',
      deletionUrl: 'https://kronaut.example.test/v1/meta/instagram/deletion',
    });
  });

  it('gives no Meta callbacks to a provider outside Meta', async () => {
    expect(await entry(X)).toMatchObject({
      callbackUrl: 'https://kronaut.example.test/v1/oauth/x_com/callback',
      deauthorizeUrl: null,
      deletionUrl: null,
    });
  });

  it('lists nothing for a registry of only mastodon and the fake provider', async () => {
    const app = routesFor(registry(['mastodon']), BASE);
    expect(await body(app)).toEqual({ providers: [] });
  });
});

describe('system.provider_apps instanceApp', () => {
  it('follows active over misconfigured over disabled over none on instance rows only', async () => {
    expect((await entry(X))?.instanceApp).toBe('none');
    await workspaceRow('x-workspace-client');
    await instanceRow('x-server-client', 'active', 'mastodon.example');
    expect((await entry(X))?.instanceApp).toBe('none');
    await instanceRow('x-disabled-client', 'disabled');
    expect((await entry(X))?.instanceApp).toBe('disabled');
    await instanceRow('x-misconfigured-client', 'misconfigured');
    expect((await entry(X))?.instanceApp).toBe('misconfigured');
    await instanceRow('x-active-client', 'active');
    expect(await entry(X)).toMatchObject({ instanceApp: 'active', signingKeyReady: true });
  });
});

describe('system.provider_apps signingKeyReady', () => {
  async function key(status: 'next' | 'active'): Promise<void> {
    await owner.withActor(CLI, async (trx) => {
      const app = await trx
        .selectFrom('provider_apps')
        .select('id')
        .where('client_id', '=', 'bluesky-client')
        .executeTakeFirstOrThrow();
      const blank = Buffer.alloc(16);
      await trx
        .insertInto('provider_app_keys')
        .values({
          provider_app_id: app.id,
          kid: `kid-${status}-0001`,
          alg: 'ES256',
          public_jwk: '{}',
          ciphertext: blank,
          nonce: blank,
          wrapped_dek: blank,
          kek_version: 1,
          status,
        })
        .execute();
    });
  }

  it('is false while the Bluesky app has no active key', async () => {
    const state = async () => {
      const bluesky = await entry('bluesky');
      return [bluesky?.instanceApp, bluesky?.signingKeyReady];
    };
    expect(await state()).toEqual(['none', true]);
    await instanceRow('bluesky-client', 'active', '', 'bluesky');
    expect(await state()).toEqual(['active', false]);
    await key('next');
    expect(await state()).toEqual(['active', false]);
    await key('active');
    expect(await state()).toEqual(['active', true]);
  });
});

describe('system.provider_apps secrets', () => {
  it('never returns a client id, secret or row id and changes no row', async () => {
    const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
    const appId = await registerSecretApp(
      { db: operator, keyring, logger: pino({ level: 'silent' }) },
      'instagram',
      CANARY_CLIENT_ID,
      CANARY_SECRET,
    );
    const before = await appRows();
    outbound.length = 0;
    const response = await read(ownerAuth);
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).not.toContain(CANARY_CLIENT_ID);
    expect(text).not.toContain(CANARY_SECRET);
    expect(text).not.toContain(appId);
    expect(text).not.toMatch(/"clientId"\s*:/);
    const parsed = JSON.parse(text) as ProviderAppsDto;
    expect(parsed.providers.find((e) => e.provider === 'instagram')?.instanceApp).toBe('active');
    expect(await appRows()).toEqual(before);
    expect(outbound).toEqual([]);
  });
});
