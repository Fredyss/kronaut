import {
  type ConnectStartInput,
  encodePublicId,
  ProviderFailure,
  type ProviderManifest,
  type ProviderRuntime,
  type RegisterAppInput,
} from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FAKE_PROVIDER, fakeManifest } from '../../steps/publish/testing.ts';
import { auditsAbout } from '../audit/testing.ts';
import { registrationBucketKey } from './connect-start.ts';
import {
  app,
  asOwner,
  BASE,
  broker,
  brokerDb,
  CANARY,
  CODE,
  connectedId,
  db,
  instanceWith,
  owner,
  root,
  SYSTEM,
  startConnect,
  stopConnect,
  workspaceId,
} from './testing.ts';

const FAKE_INSTANCE = 'fake_instance';
const HOST = 'social.example.org';
const CAPABILITIES = { instance: { maxCharacters: 500 }, fetchedAt: '2026-10-26T12:00:00Z' };

let test: TestDatabase;
let registerFailure: Error | null = null;
let finishFailure: Error | null = null;
const registrations: RegisterAppInput[] = [];
const starts: ConnectStartInput[] = [];

const manifest: ProviderManifest = {
  ...fakeManifest,
  id: FAKE_INSTANCE,
  auth: { ...fakeManifest.auth, instanceScoped: true },
  egressHosts: ['*'],
};

const runtime: ProviderRuntime = {
  id: FAKE_INSTANCE,
  parseCredentials: (value) => value,
  async registerApp(_ctx, input) {
    registrations.push(input);
    if (registerFailure !== null) throw registerFailure;
    const n = registrations.length;
    return { clientId: `client-${n}`, clientSecret: `CANARY_secret_${n}` };
  },
  async connectStart(_ctx, input) {
    starts.push(input);
    const url = new URL(`https://${input.app.instanceHost}/oauth/authorize`);
    url.searchParams.set('state', input.state);
    return { authorizationUrl: url.toString(), pending: { verifier: CANARY } };
  },
  async connectFinish(_ctx, input) {
    if (finishFailure !== null) throw finishFailure;
    return [
      {
        providerAccountId: `42@${input.app.instanceHost}`,
        accountKind: 'personal',
        handle: `@alice@${input.app.instanceHost}`,
        displayName: 'Alice',
        credentials: { accessToken: 'CANARY_access' },
        grantedScopes: ['write:statuses'],
        capabilities: CAPABILITIES,
      },
    ];
  },
  publish: () => Promise.reject(new Error('not used')),
};

async function request(body: Record<string, unknown>, server = app): Promise<Response> {
  return await server.request(
    `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/channels/connect`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: BASE, cookie: owner },
      body: JSON.stringify({ provider: FAKE_INSTANCE, ...body }),
    },
  );
}

async function detail(response: Response, status = 422) {
  expect(response.status).toBe(status);
  const body = (await response.json()) as {
    error: { code: string; details?: { path: string; code: string }[] };
  };
  return { code: body.error.code, details: body.error.details };
}

async function begin(instance: string): Promise<string> {
  const response = await request({ instance });
  expect(response.status).toBe(200);
  const { authorizationUrl } = (await response.json()) as { authorizationUrl: string };
  return new URL(authorizationUrl).searchParams.get('state') ?? '';
}

async function callback(state: string, server = `/${HOST}`): Promise<URL> {
  const query = new URLSearchParams({ state, code: CODE });
  const response = await app.request(
    `${BASE}/v1/oauth/${FAKE_INSTANCE}/callback${server}?${query}`,
    {
      headers: { cookie: owner },
    },
  );
  expect(response.status).toBe(303);
  return new URL(response.headers.get('location') ?? '');
}

function apps(host = HOST) {
  return brokerDb.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('provider_apps')
      .select(['id', 'client_id', 'status', 'instance_host'])
      .select(sql<string>`encode(client_secret_ciphertext, 'escape')`.as('sealed'))
      .where('provider', '=', FAKE_INSTANCE)
      .where('instance_host', '=', host)
      .orderBy('created_at')
      .execute(),
  );
}

function resetBucket(): Promise<unknown> {
  return db.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('rate_buckets')
      .set({ window_start: sql<Date>`now() - interval '2 hours'` })
      .where('key', '=', registrationBucketKey(workspaceId))
      .execute(),
  );
}

beforeAll(async () => {
  test = await startTestDatabase();
  const { registerApp: _register, ...instanceWide } = runtime;
  await startConnect(test, { ...instanceWide, id: FAKE_PROVIDER }, [{ manifest, runtime }]);
});

beforeEach(resetBucket);

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

describe('instance-scoped connect start', () => {
  it('requires an instance for an instance-scoped provider and refuses it for others', async () => {
    const before = registrations.length;
    expect(await detail(await request({}))).toEqual({
      code: 'unprocessable',
      details: [{ path: 'body.instance', code: 'required' }],
    });
    expect(await detail(await request({ provider: FAKE_PROVIDER, instance: HOST }))).toEqual({
      code: 'unprocessable',
      details: [{ path: 'body.instance', code: 'not_supported' }],
    });
    for (const instance of ['localhost', `${HOST}:8443`, `https://${HOST}/about`, '10.0.0.1']) {
      expect((await detail(await request({ instance }))).details).toEqual([
        { path: 'body.instance', code: 'invalid' },
      ]);
    }
    expect(registrations).toHaveLength(before);
  });

  it('registers a sealed app on the first connect and reuses it on the next', async () => {
    const host = 'first.example.org';
    const before = registrations.length;
    const n = before + 1;
    await begin('First.Example.ORG');
    expect(registrations.slice(before)).toEqual([
      {
        instanceHost: host,
        redirectUri: `${BASE}/v1/oauth/${FAKE_INSTANCE}/callback/first.example.org`,
        clientName: 'Kronaut',
      },
    ]);
    const [row] = await apps(host);
    expect(row).toMatchObject({ client_id: `client-${n}`, status: 'active', instance_host: host });
    expect(row?.sealed).not.toContain('CANARY_secret');
    expect(starts.at(-1)?.app).toMatchObject({
      clientId: `client-${n}`,
      clientSecret: `CANARY_secret_${n}`,
      instanceHost: host,
    });

    await begin(`https://${host}/`);
    expect(registrations).toHaveLength(n);
    expect(await apps(host)).toHaveLength(1);
    expect(starts.at(-1)?.app.clientId).toBe(`client-${n}`);
  });

  it('does not reuse an app registered for another callback', async () => {
    const stale = 'stale.example.org';
    await brokerDb.withActor(SYSTEM, (trx) =>
      trx
        .insertInto('provider_apps')
        .values({
          provider: FAKE_INSTANCE,
          instance_host: stale,
          client_id: 'stale-client',
          redirect_uri: 'https://old.example.com/v1/oauth/callback',
        })
        .execute(),
    );
    const before = registrations.length;
    await begin(stale);
    expect(registrations).toHaveLength(before + 1);
    expect(starts.at(-1)?.app.clientId).not.toBe('stale-client');
    expect(await apps(stale)).toHaveLength(2);
  });

  it('maps registration failures and stores no app', async () => {
    const cases: [ProviderFailure, number, { path: string; code: string }][] = [
      [new ProviderFailure({ kind: 'transient' }), 503, { path: '', code: '' }],
      [
        new ProviderFailure({ kind: 'permanent', code: 'app_registration_rejected' }),
        422,
        { path: 'body.instance', code: 'provider_rejected' },
      ],
      [
        new ProviderFailure({ kind: 'app_config', code: 'x' }),
        422,
        { path: 'body.provider', code: 'app_config' },
      ],
    ];
    try {
      for (const [failure, status, expected] of cases) {
        registerFailure = failure;
        const { details } = await detail(await request({ instance: 'down.example.net' }), status);
        if (status === 422) expect(details).toEqual([expected]);
      }
    } finally {
      registerFailure = null;
    }
    expect(await apps('down.example.net')).toEqual([]);
  });

  it('takes a registration after all when the app goes missing before the broker looks', async () => {
    const host = 'vanishes.example.net';
    await begin(host);
    const before = registrations.length;
    const asked: unknown[] = [];
    const cut = instanceWith({
      async call(name, input) {
        if (asked.push((input as { mayRegister?: boolean }).mayRegister) === 1) {
          await root.withActor(SYSTEM, (trx) =>
            trx
              .updateTable('provider_apps')
              .set({ status: 'misconfigured' })
              .where('instance_host', '=', host)
              .execute(),
          );
        }
        return await broker.call(name, input);
      },
    });
    expect((await request({ instance: host }, cut)).status).toBe(200);
    expect(asked).toEqual([false, true]);
    expect(registrations.length - before).toBe(1);
  });

  it('caps registrations at 10 per workspace per hour', async () => {
    await begin(HOST);
    await resetBucket();
    const before = registrations.length;
    for (let i = 0; i < 10; i += 1) await begin(`s${i}.example.net`);
    expect(await detail(await request({ instance: 's10.example.net' }), 429)).toMatchObject({
      code: 'rate_limited',
    });
    expect(registrations.length - before).toBe(10);
    await begin(HOST);
    expect(registrations.length - before).toBe(10);
    await resetBucket();
    await begin('s10.example.net');
    expect(registrations.length - before).toBe(11);
  });
});

describe('instance-scoped connect callback', () => {
  it('stores the account with its capabilities and an id qualified by the host', async () => {
    const id = connectedId(await callback(await begin(HOST)));
    const instanceApp = (await apps()).find((row) => row.status === 'active');
    const row = await asOwner((trx) =>
      trx
        .selectFrom('social_accounts')
        .select(['provider_account_id', 'handle', 'capabilities', 'provider_app_id'])
        .where('id', '=', id)
        .executeTakeFirstOrThrow(),
    );
    expect(row).toEqual({
      provider_account_id: `42@${HOST}`,
      handle: `@alice@${HOST}`,
      capabilities: CAPABILITIES,
      provider_app_id: instanceApp?.id,
    });
  });

  it.each([
    ['of another server', '/other.example.org'],
    ['without a server', ''],
  ])('refuses the address %s and uses the connect up', async (_which, server) => {
    const state = await begin(HOST);
    expect((await callback(state, server)).searchParams.get('error')).toBe('state_invalid');
    expect((await callback(state)).searchParams.get('error')).toBe('state_invalid');
  });

  it('marks the app misconfigured on invalid_client so the next start registers again', async () => {
    const state = await begin(HOST);
    finishFailure = new ProviderFailure({ kind: 'app_config', code: 'invalid_client' });
    try {
      expect((await callback(state)).searchParams.get('error')).toBe('app_config');
    } finally {
      finishFailure = null;
    }
    expect((await apps()).map((r) => r.status)).toEqual(['misconfigured']);
    const [broken] = await apps();
    expect(await asOwner((trx) => auditsAbout(trx, broken?.id ?? ''))).toEqual([
      expect.objectContaining({
        actor_kind: 'system',
        surface: 'ui',
        action: 'provider_app.misconfigured',
        error_code: 'invalid_client',
        request_id: expect.any(String),
      }),
    ]);
    const before = registrations.length;
    await begin(HOST);
    expect(registrations.length).toBe(before + 1);
    const rows = await apps();
    expect(rows.map((r) => r.status)).toEqual(['misconfigured', 'active']);
    expect(starts.at(-1)?.app.clientId).toBe(rows[1]?.client_id);
  });
});
