import {
  type ConnectedAccount,
  decodePublicId,
  encodePublicId,
  type ProviderManifest,
  type ProviderRuntime,
} from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectError, loginAs, requestAs } from '../../../base/http/testing.ts';
import { loadCredential } from '../../../infrastructure/credentials/credential-store.ts';
import { FAKE_PROVIDER, fakeManifest } from '../../../steps/publish/testing.ts';
import {
  admin,
  app,
  asBroker,
  asOwner,
  BASE,
  begin,
  callback,
  db,
  editor,
  keyDeps,
  keyring,
  owner,
  ownerId,
  registerApp,
  root,
  SYSTEM,
  startConnect,
  stopConnect,
  workspaceId,
} from '../testing.ts';

const FAKE_PICKS = 'fake_picks';
const FAKE_GONE = 'fake_gone';
let offered: readonly ConnectedAccount<unknown>[] = [];
let whileFinishing: () => Promise<void> = async () => undefined;
let test: TestDatabase;

const picksManifest: ProviderManifest = {
  ...fakeManifest,
  id: FAKE_PICKS,
  auth: {
    connect: 'redirect',
    kind: 'bot_token',
    refresh: 'none',
    warnLeadMs: 0,
    connectPicker: 'kronaut',
  },
};

const picksRuntime: ProviderRuntime = {
  id: FAKE_PICKS,
  parseCredentials: (value) => value,
  async connectStart(_ctx, input) {
    const url = new URL('https://fake.example.test/install');
    url.searchParams.set('state', input.state);
    return { authorizationUrl: url.toString(), pending: {} };
  },
  connectFinish: async () => {
    await whileFinishing();
    return offered;
  },
  publish: () => Promise.reject(new Error('not used')),
};

const goneManifest: ProviderManifest = { ...picksManifest, id: FAKE_GONE };
const goneRuntime: ProviderRuntime = { ...picksRuntime, id: FAKE_GONE };

const fakeRuntime: ProviderRuntime = {
  ...picksRuntime,
  id: FAKE_PROVIDER,
  connectFinish: async () => [],
};

function channel(id: string): ConnectedAccount<unknown> {
  return {
    providerAccountId: id,
    accountKind: 'channel',
    displayName: `#chan-${id}`,
    handle: 'Ada Lounge',
    credentials: { guildId: '1', channelId: id },
    grantedScopes: ['bot'],
  };
}

const ws = () => encodePublicId('workspace', workspaceId);
const url = (selectionId: string, workspace = ws()) =>
  `${BASE}/v1/workspaces/${workspace}/channels/selections/${selectionId}`;

async function offer(ids: readonly string[], provider = FAKE_PICKS): Promise<string> {
  offered = ids.map(channel);
  const location = await callback(await begin(owner, undefined, provider), owner, provider);
  expect(`${location.origin}${location.pathname}`).toBe(`${BASE}/channels`);
  expect(location.searchParams.get('error')).toBeNull();
  expect(location.searchParams.get('connected')).toBeNull();
  return location.searchParams.get('pick') ?? '';
}

function read(selectionId: string, cookie = owner, workspace = ws()) {
  return requestAs(app, { cookie }, { method: 'GET', url: url(selectionId, workspace) });
}

function confirm(selectionId: string, accounts: readonly string[], key?: string) {
  return requestAs(
    app,
    { cookie: owner },
    { method: 'POST', url: `${url(selectionId)}/confirm`, body: { accounts }, key },
  );
}

function accountRows() {
  return asOwner((trx) =>
    trx
      .selectFrom('social_accounts')
      .select(['id', 'provider_account_id', 'display_name'])
      .where('provider', '=', FAKE_PICKS)
      .orderBy('provider_account_id')
      .execute(),
  );
}

async function otherWorkspace(): Promise<string> {
  return await db.withActor({ kind: 'user', id: ownerId }, async (trx) => {
    const result = await sql<{ workspace_id: string }>`
      select workspace_id from provision_organization('Org 2', 'Second', 'ws-second', 'Europe/Bratislava')
    `.execute(trx);
    return result.rows[0]?.workspace_id ?? '';
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startConnect(test, fakeRuntime, [
    { manifest: picksManifest, runtime: picksRuntime },
    { manifest: goneManifest, runtime: goneRuntime },
  ]);
  await registerApp(FAKE_PICKS);
  await registerApp(FAKE_GONE);
});

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

describe('connect selection', () => {
  it('offers the candidates instead of saving them, and sealed', async () => {
    const before = await accountRows();
    const selectionId = await offer(['10', '20']);
    expect(selectionId).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await accountRows()).toEqual(before);
    const response = await read(selectionId);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      provider: FAKE_PICKS,
      items: [
        { id: '10', displayName: '#chan-10', handle: 'Ada Lounge' },
        { id: '20', displayName: '#chan-20', handle: 'Ada Lounge' },
      ],
    });
    const stored = await root.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('channel_connects as c')
        .select(sql<string>`c::text || encode(c.ciphertext, 'escape')`.as('row'))
        .where('step', '=', 'choice')
        .execute(),
    );
    expect(stored.length).toBeGreaterThan(0);
    expect(JSON.stringify(stored)).not.toContain('chan-10');
    expect(JSON.stringify(stored)).not.toContain(selectionId);
  });

  it('offers nothing without an open session at the save', async () => {
    const { cookie } = await loginAs(app, 'admin');
    const state = await begin(cookie, undefined, FAKE_PICKS);
    offered = [channel('25')];
    whileFinishing = async () => {
      const left = await requestAs(
        app,
        { cookie },
        { method: 'POST', url: `${BASE}/v1/auth/logout` },
      );
      expect(left.status).toBe(204);
    };
    try {
      const location = await callback(state, cookie, FAKE_PICKS);
      expect(location.searchParams.get('error')).toBe('session_mismatch');
      expect(location.searchParams.get('pick')).toBeNull();
    } finally {
      whileFinishing = async () => undefined;
    }
  });

  it('refuses another user, another workspace and a role without connect', async () => {
    const selectionId = await offer(['30']);
    await expectError(await read(selectionId, admin), 404, 'not_found');
    await expectError(await read(selectionId, editor), 403, 'forbidden');
    const second = encodePublicId('workspace', await otherWorkspace());
    await expectError(await read(selectionId, owner, second), 404, 'not_found');
    expect((await read(selectionId)).status).toBe(200);
  });

  it('connects only a subset of what was offered, once', async () => {
    const selectionId = await offer(['40', '50', '60']);
    const outside = await confirm(selectionId, ['40', '99']);
    const issue = await expectError(outside, 422, 'unprocessable');
    expect(issue.details).toEqual([{ path: 'body.accounts', code: 'not_offered' }]);
    expect(await accountRows()).toEqual([]);

    const key = crypto.randomUUID();
    const response = await confirm(selectionId, ['60', '40', '40'], key);
    expect(response.status).toBe(200);
    const { connected } = (await response.json()) as { connected: string[] };
    const rows = await accountRows();
    expect(rows.map((row) => row.provider_account_id)).toEqual(['40', '60']);
    const ids = connected.map((id) => decodePublicId('socialAccount', id));
    expect(new Set(ids)).toEqual(new Set(rows.map((row) => row.id)));

    const credential = await asBroker((trx) =>
      loadCredential(trx, keyring, {
        workspaceId,
        socialAccountId: rows[0]?.id ?? '',
        kind: 'bot_token',
      }),
    );
    expect(credential?.value).toEqual({ guildId: '1', channelId: '40' });
    const audits = await asOwner((trx) =>
      trx
        .selectFrom('audit_events')
        .select('action')
        .where(
          'resource_id',
          'in',
          rows.map((row) => row.id),
        )
        .execute(),
    );
    expect(audits.map((row) => row.action)).toEqual(['channel.connected', 'channel.connected']);

    const replay = await confirm(selectionId, ['60', '40', '40'], key);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ connected });
    await expectError(await confirm(selectionId, ['50']), 404, 'not_found');
    await expectError(await read(selectionId), 404, 'not_found');
  });

  it('caps the selection at the connect limit', async () => {
    const ids = Array.from({ length: 101 }, (_, n) => `${1000 + n}`);
    const selectionId = await offer(ids);
    const issue = await expectError(await confirm(selectionId, ids), 422, 'unprocessable');
    expect(issue.details).toEqual([{ path: 'body.accounts', code: 'too_many_accounts' }]);
    expect((await read(selectionId)).status).toBe(200);
  });

  it('expires after its time to live', async () => {
    const selectionId = await offer(['70']);
    await root.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('channel_connects')
        .set({ expires_at: sql<Date>`now() - interval '1 second'` })
        .execute(),
    );
    await expectError(await read(selectionId), 404, 'not_found');
    await expectError(await confirm(selectionId, ['70']), 404, 'not_found');
  });

  it('expires when the app it was offered through is removed', async () => {
    const selectionId = await offer(['75'], FAKE_GONE);
    await keyDeps().db.withActor(SYSTEM, (trx) =>
      trx.deleteFrom('provider_apps').where('provider', '=', FAKE_GONE).execute(),
    );
    await expectError(await confirm(selectionId, ['75']), 404, 'not_found');
  });

  it('cancels without connecting anything, and a repeat is harmless', async () => {
    const selectionId = await offer(['80']);
    const cancel = () =>
      requestAs(app, { cookie: owner }, { method: 'DELETE', url: url(selectionId) });
    expect((await cancel()).status).toBe(204);
    expect((await cancel()).status).toBe(204);
    await expectError(await read(selectionId), 404, 'not_found');
    expect((await accountRows()).map((row) => row.provider_account_id)).not.toContain('80');
  });

  it('fails an empty offer with no_accounts', async () => {
    offered = [];
    const location = await callback(await begin(owner, undefined, FAKE_PICKS), owner, FAKE_PICKS);
    expect(location.searchParams.get('error')).toBe('no_accounts');
  });
});
