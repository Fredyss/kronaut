import {
  type ConnectedAccount,
  encodePublicId,
  ProviderFailure,
  type ProviderManifest,
  type ProviderRuntime,
} from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { askBroker, askForPerson } from '../../base/broker/ask.ts';
import { createBrokerClient } from '../../base/broker/client.ts';
import { requestAs } from '../../base/http/testing.ts';
import { loadCredential } from '../../infrastructure/credentials/credential-store.ts';
import { FAKE_PROVIDER, fakeManifest } from '../../steps/publish/testing.ts';
import { routeKey, sha256Hex } from './connect-route.ts';
import {
  admin,
  app,
  asBroker,
  asOwner,
  BASE,
  begin,
  broker,
  CODE,
  callback,
  connectedId,
  db,
  fakeAppId,
  instanceWith,
  keyring,
  lines,
  owner,
  ownerId,
  permitted,
  registerApp,
  root,
  SYSTEM,
  startConnect,
  stopConnect,
  workspaceId,
} from './testing.ts';

const PICKS = 'fake_picks';
const SECRET = 'CANARY_token_of_the_network';
let test: TestDatabase;
let remote = 'one';
let finishFailure: Error | null = null;

const picksManifest: ProviderManifest = {
  ...fakeManifest,
  id: PICKS,
  auth: { ...fakeManifest.auth, connectPicker: 'kronaut' },
};

function runtimeOf(id: string): ProviderRuntime {
  return {
    id,
    parseCredentials: (value) => value,
    async connectStart(_ctx, input) {
      const url = new URL('https://fake.example.test/authorize');
      url.searchParams.set('state', input.state);
      return { authorizationUrl: url.toString(), pending: { verifier: 'CANARY_verifier' } };
    },
    async connectFinish(): Promise<readonly ConnectedAccount<unknown>[]> {
      if (finishFailure !== null) throw finishFailure;
      return [
        {
          providerAccountId: remote,
          accountKind: 'profile',
          displayName: 'Fake',
          credentials: { accessToken: `${SECRET}_${remote}` },
          grantedScopes: [],
        },
      ];
    },
    publish: () => Promise.reject(new Error('not used')),
    publicDocuments: ({ clientId }) => ({ 'client-metadata.json': { client_id: clientId } }),
  };
}

const errorOf = (location: URL) => location.searchParams.get('error');

function pendingRows() {
  return root.withActor(SYSTEM, (trx) =>
    trx.selectFrom('channel_connects').select(['id', 'step', 'provider']).execute(),
  );
}

async function offered(id: string): Promise<string> {
  remote = id;
  const location = await callback(await begin(owner, undefined, PICKS), owner, PICKS);
  return location.searchParams.get('pick') ?? '';
}

function selection(offerId: string, method: 'GET' | 'POST' = 'GET', accounts: string[] = []) {
  const workspace = encodePublicId('workspace', workspaceId);
  const url = `${BASE}/v1/workspaces/${workspace}/channels/selections/${offerId}`;
  return method === 'GET'
    ? requestAs(app, { cookie: owner }, { method, url })
    : requestAs(app, { cookie: owner }, { method, url: `${url}/confirm`, body: { accounts } });
}

function setApp(id: string, status: 'active' | 'disabled') {
  return root.withActor({ kind: 'cli' }, (trx) =>
    trx.updateTable('provider_apps').set({ status }).where('id', '=', id).execute(),
  );
}

function appOf(provider: string): Promise<string> {
  return root.withActor(SYSTEM, async (trx) => {
    const row = await trx
      .selectFrom('provider_apps')
      .select('id')
      .where('provider', '=', provider)
      .where('status', '=', 'active')
      .executeTakeFirstOrThrow();
    return row.id;
  });
}

function channelOf(id: string) {
  return asBroker(async (trx) => {
    const row = await trx
      .selectFrom('social_accounts')
      .select(['provider_app_id', 'provider_account_id'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow();
    const ref = { workspaceId, socialAccountId: id, kind: 'oauth' } as const;
    const stored = await loadCredential(trx, keyring, ref);
    return { appId: row.provider_app_id, value: stored?.value, version: stored?.version };
  });
}

async function secondWorkspace(): Promise<string> {
  return await db.withActor({ kind: 'user', id: ownerId }, async (trx) => {
    const { rows } = await sql<{ workspace_id: string }>`
      select workspace_id from provision_organization('Two', 'Two', 'ws-two', 'Europe/Bratislava')
    `.execute(trx);
    return rows[0]?.workspace_id ?? '';
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startConnect(test, runtimeOf(FAKE_PROVIDER), [
    { manifest: picksManifest, runtime: runtimeOf(PICKS) },
  ]);
  await registerApp(PICKS);
});

afterEach(() => {
  finishFailure = null;
});

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

describe('the callback of a connect', () => {
  it('connects once when the same callback comes twice at once', async () => {
    remote = 'twice';
    const state = await begin();
    const locations = await Promise.all([callback(state), callback(state)]);
    expect(locations.map(errorOf).sort()).toEqual(['state_invalid', null].sort());
    expect(locations.filter((url) => url.searchParams.has('connected'))).toHaveLength(1);
  });

  it('gives the row to one of two calls that both reach the broker', async () => {
    remote = 'twice-broker';
    const state = await begin();
    const sessionHash = await sessionHashOf();
    const finish = () =>
      askForPerson(permitted, broker, 'channel.connect_finish', {
        workspaceId,
        provider: FAKE_PROVIDER,
        instanceHost: null,
        params: { state, code: CODE },
        sessionHash,
        who: { userId: ownerId, requestId: crypto.randomUUID() },
      });
    const answers = await Promise.all([finish(), finish()]);
    expect(answers.map(({ kind }) => kind).sort()).toEqual(['failed', 'offered']);
    expect(answers.find(({ kind }) => kind === 'failed')).toMatchObject({ code: 'state_invalid' });
  });

  it('finds nothing when the routing entry names another workspace', async () => {
    remote = 'elsewhere';
    const state = await begin();
    const other = await secondWorkspace();
    await db.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('ephemeral_kv')
        .set({ value: JSON.stringify({ workspace_id: other }) })
        .where('key', '=', routeKey(sha256Hex(state)))
        .execute(),
    );
    expect(errorOf(await callback(state))).toBe('state_invalid');
    const made = await root.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('social_accounts')
        .select('id')
        .where('provider_account_id', '=', remote)
        .execute(),
    );
    expect(made).toEqual([]);
  });

  it.each([
    ['another network', PICKS, () => owner, 'state_invalid'],
    ['another person', FAKE_PROVIDER, () => admin, 'session_mismatch'],
  ])('uses the row up for %s', async (_who, provider, cookie, code) => {
    await root.withActor(SYSTEM, (trx) => trx.deleteFrom('channel_connects').execute());
    const state = await begin();
    expect(await pendingRows()).toHaveLength(1);
    expect(errorOf(await callback(state, cookie(), provider))).toBe(code);
    expect(await pendingRows()).toEqual([]);
  });

  it.each([
    ['short', `echo_${CODE}`],
    ['across the length limit', `${'x'.repeat(50)}${CODE}`],
  ])('drops a %s error text of the network that repeats the code (SEC-08)', async (_n, code) => {
    lines.length = 0;
    finishFailure = new ProviderFailure({ kind: 'permanent', code });
    const location = await callback(await begin());
    expect(errorOf(location)).toBe('provider_error');
    expect(location.toString()).not.toContain('CODE_one');
    expect(lines.join('\n')).toContain('unrecognised');
    expect(lines.join('\n')).not.toContain('CODE_one');
  });

  it('connects nothing when the broker stops before it answers, and works the next time', async () => {
    remote = 'broker-died';
    const query = new URLSearchParams({ state: await begin(), code: CODE });
    const cut = instanceWith(createBrokerClient(async () => ({ kind: 'unknown' })));
    const response = await cut.request(`${BASE}/v1/oauth/${FAKE_PROVIDER}/callback?${query}`, {
      headers: { cookie: owner },
    });
    expect(errorOf(new URL(response.headers.get('location') ?? ''))).toBe('server_error');
    expect(await callback(await begin()).then(connectedId)).not.toBe('');
  });
});

async function sessionHashOf(): Promise<string> {
  return await root.withActor(SYSTEM, async (trx) => {
    const row = await trx
      .selectFrom('channel_connects')
      .select('session_hash')
      .where('step', '=', 'callback')
      .orderBy('created_at', 'desc')
      .limit(1)
      .executeTakeFirstOrThrow();
    return row.session_hash?.toString('hex') ?? '';
  });
}

describe('an offer that waits for a choice', () => {
  it('shows the same list each time and connects nothing that was not offered', async () => {
    const offerId = await offered('reload');
    const first = await (await selection(offerId)).json();
    expect(first).toMatchObject({ items: [{ id: 'reload' }] });
    expect((await selection(offerId, 'POST', ['stranger'])).status).toBe(422);
    expect(await (await selection(offerId)).json()).toEqual(first);
  });

  it('connects nothing once its network app was switched off', async () => {
    const offerId = await offered('switched-off');
    const appId = await appOf(PICKS);
    await setApp(appId, 'disabled');
    try {
      const refused = await selection(offerId, 'POST', ['switched-off']);
      expect(refused.status).toBe(404);
    } finally {
      await setApp(appId, 'active');
    }
    expect((await selection(offerId, 'POST', ['switched-off'])).status).toBe(200);
  });

  it('is deleted by the clean-up once it has expired', async () => {
    await root.withActor(SYSTEM, (trx) => trx.deleteFrom('channel_connects').execute());
    await offered('expired');
    await root.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('channel_connects')
        .set({ expires_at: sql<Date>`now() - interval '1 second'` })
        .execute(),
    );
    const waiting = await offered('waiting');
    expect(await askBroker(broker, 'workspace.tidy', { workspaceId })).toMatchObject({
      connects: 1,
    });
    expect((await selection(waiting)).status).toBe(200);
  });

  it('cannot be read by the database role of the app (SEC-06)', async () => {
    await offered('unread');
    await expect(
      asOwner((trx) => trx.selectFrom('channel_connects').select('id').execute()),
    ).rejects.toMatchObject({ code: '42501' });
  });
});

describe('connecting a channel again', () => {
  it('gives another account a channel of its own and leaves the first alone', async () => {
    remote = 'first';
    const first = connectedId(await callback(await begin()));
    const before = await channelOf(first);
    remote = 'second';
    const second = connectedId(await callback(await begin()));
    expect(second).not.toBe(first);
    expect(await channelOf(first)).toEqual(before);
  });

  it('changes the credential and the network app together', async () => {
    remote = 'moved';
    const id = connectedId(await callback(await begin()));
    const old = await fakeAppId();
    expect(await channelOf(id)).toMatchObject({ appId: old, version: 1 });
    await setApp(old, 'disabled');
    const next = await root.withActor({ kind: 'cli' }, (trx) =>
      trx
        .insertInto('provider_apps')
        .values({ provider: FAKE_PROVIDER, client_id: 'fake-client-2' })
        .returning('id')
        .executeTakeFirstOrThrow(),
    );
    expect(connectedId(await callback(await begin()))).toBe(id);
    expect(await channelOf(id)).toMatchObject({ appId: next.id, version: 2 });
    await setApp(next.id, 'disabled');
    await setApp(old, 'active');
  });
});

describe('what the broker refuses', () => {
  it.each([
    ['an address for a network that has only one', 'evil.example.test'],
    ['an address that is not a bare host', 'https://evil.example.test/x'],
  ])('starts no connect with %s (SEC-07)', async (_what, instanceHost) => {
    const outcome = await broker.call('channel.connect_start', {
      workspaceId,
      provider: FAKE_PROVIDER,
      instanceHost,
      loginHint: null,
      mayRegister: true,
      sessionHash: 'a'.repeat(64),
      who: { userId: ownerId, requestId: crypto.randomUUID() },
    });
    expect(outcome).toEqual({ kind: 'refused', reason: 'invalid_request' });
  });
});

describe('public documents', () => {
  it('are served while the broker is stopped', async () => {
    const stopped = createBrokerClient(async () => ({ kind: 'not_started' }));
    const response = await instanceWith(stopped).request(
      `${BASE}/oauth/${FAKE_PROVIDER}/client-metadata.json`,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ client_id: 'fake-client' });
  });
});
