import {
  type ChatRuntime,
  encodePublicId,
  ProviderFailure,
  type ProviderManifest,
} from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { askForPerson } from '../../../base/broker/ask.ts';
import { openTransactions, requestAs, type TestRequest } from '../../../base/http/testing.ts';
import { loadProviderApp } from '../../../infrastructure/credentials/credential-store.ts';
import { FAKE_PROVIDER, fakeManifest } from '../../../steps/publish/testing.ts';
import { whileDemoted } from '../../../testing/lock-wait.ts';
import {
  admin,
  adminId,
  app,
  asBroker,
  asOwner,
  BASE,
  broker,
  db,
  editor,
  keyring,
  lines,
  owner,
  ownerId,
  permitted,
  setAdminRole,
  startConnect,
  stopConnect,
  workspaceId,
} from '../testing.ts';

const TELEGRAM = 'telegram';
const TOKEN = '111111:CANARY_first_token';
const ROTATED = '111111:CANARY_rotated_token';
const OTHER_BOT = '222222:CANARY_other_bot';
const REVOKED = '333333:CANARY_revoked';
const BOTS: Readonly<Record<string, { id: string; username: string }>> = {
  [TOKEN]: { id: '111111', username: 'first_bot' },
  [ROTATED]: { id: '111111', username: 'first_bot' },
  [OTHER_BOT]: { id: '222222', username: 'other_bot' },
};

let test: TestDatabase;
let root: Database;
const openDuringCall: number[] = [];
let whileAsking: () => Promise<void> = async () => undefined;

const manifest: ProviderManifest = {
  ...fakeManifest,
  id: TELEGRAM,
  workspaceApps: true,
  auth: { connect: 'chat', kind: 'bot_token', refresh: 'none', warnLeadMs: 0 },
};
const runtime: ChatRuntime = {
  id: TELEGRAM,
  parseCredentials: (value) => value,
  connectStart: () => Promise.reject(new Error('not used')),
  connectFinish: () => Promise.reject(new Error('not used')),
  publish: () => Promise.reject(new Error('not used')),
  async identifyBot(_ctx, token) {
    openDuringCall.push(await openTransactions(db));
    await whileAsking();
    const bot = BOTS[token];
    if (bot === undefined)
      throw new ProviderFailure({ kind: 'app_config', code: 'bot_token_invalid' });
    return bot;
  },
  connectChat: () => Promise.reject(new Error('not used')),
};

function url(path: string): string {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/provider-apps${path}`;
}

async function call(cookie: string, request: Omit<TestRequest, 'url'> & { path: string }) {
  const response = await requestAs(app, { cookie }, { ...request, url: url(request.path) });
  const text = await response.text();
  expect(text).not.toContain('CANARY');
  return { status: response.status, json: text === '' ? null : JSON.parse(text) };
}

function saveToken(botToken: string, cookie = owner) {
  return call(cookie, { method: 'PUT', path: `/${TELEGRAM}/bot-token`, body: { botToken } });
}

async function botAppId(): Promise<string> {
  const row = await asOwner((trx) =>
    trx
      .selectFrom('provider_apps')
      .select('id')
      .where('provider', '=', TELEGRAM)
      .where('status', '<>', 'disabled')
      .executeTakeFirstOrThrow(),
  );
  return row.id;
}

async function openedToken(): Promise<string | undefined> {
  const id = await botAppId();
  const stored = await asBroker((trx) =>
    loadProviderApp(trx, keyring, { id }, { publicBaseUrl: BASE }),
  );
  return stored?.app.botToken;
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startConnect(test, { ...runtime, id: FAKE_PROVIDER }, [{ manifest, runtime }]);
  root = createDatabase({ connectionString: test.ownerUrl });
});

beforeEach(async () => {
  await root.withActor({ kind: 'cli' }, (trx) =>
    trx.deleteFrom('provider_apps').where('provider', '=', TELEGRAM).execute(),
  );
});

afterAll(async () => {
  await root?.destroy();
  await stopConnect();
  await test?.stop();
});

describe('saving a bot token', () => {
  it('saves nothing for a person who lost the right during the call', async () => {
    const saved = () =>
      asBroker(async (trx) => ({
        apps: await trx.selectFrom('provider_apps').selectAll().orderBy('id').execute(),
        audits: await trx.selectFrom('audit_events').select('id').orderBy('id').execute(),
      }));
    const before = await saved();
    whileAsking = () => setAdminRole('viewer');
    try {
      expect((await saveToken(ROTATED, admin)).status).toBe(403);
    } finally {
      whileAsking = async () => undefined;
      await setAdminRole('admin');
    }
    expect(await saved()).toEqual(before);
  });

  it('saves only what the network was asked about, for the same person, a minute long', async () => {
    const input = {
      workspaceId,
      provider: TELEGRAM,
      botToken: TOKEN,
      who: { userId: ownerId, requestId: 'r' },
    };
    const save = (other: Partial<typeof input> = {}) =>
      askForPerson(permitted, broker, 'app.save_bot_token', { ...input, ...other });
    const refused = { kind: 'not_checked' };
    expect(await askForPerson(permitted, broker, 'app.check_bot_token', input)).toEqual({
      result: 'checked',
    });
    expect(await save({ botToken: OTHER_BOT })).toEqual(refused);
    expect(await save({ who: { userId: adminId, requestId: 'r' } })).toEqual(refused);
    expect(await save({ workspaceId: crypto.randomUUID() })).toEqual(refused);
    const later = performance.now() + 60_000;
    const clock = vi.spyOn(performance, 'now').mockReturnValue(later);
    try {
      expect(await save()).toEqual(refused);
    } finally {
      clock.mockRestore();
    }
    expect(await askForPerson(permitted, broker, 'app.check_bot_token', input)).toEqual({
      result: 'checked',
    });
    expect((await save()).kind).not.toBe('not_checked');
  });

  it('asks the network before its transaction opens', async () => {
    openDuringCall.length = 0;
    expect((await saveToken(TOKEN)).status).toBe(200);
    expect(openDuringCall).toEqual([0]);
  });
});

describe('bot token registration', () => {
  it('lets only owners and admins save a bot, and checks its shape first', async () => {
    expect((await saveToken(TOKEN, editor)).status).toBe(403);
    const malformed = await saveToken('not-a-token');
    expect(malformed.status).toBe(400);
    expect(malformed.json.error.details[0].path).toBe('body.botToken');
    const refused = await saveToken(REVOKED);
    expect(refused.status).toBe(422);
    expect(refused.json.error.details).toEqual([
      { path: 'body.botToken', code: 'bot_token_invalid' },
    ]);
  });

  it('lists the bot provider among the supported ones and as a bot', async () => {
    const listed = await call(owner, { method: 'GET', path: '' });
    expect(listed.status).toBe(200);
    expect(listed.json.supported).toEqual([TELEGRAM]);
    expect(listed.json.bots).toEqual([TELEGRAM]);
  });

  it('refuses a client secret for a bot provider and a bot token for a secret provider', async () => {
    const secret = await call(owner, {
      method: 'POST',
      path: '',
      body: { provider: TELEGRAM, clientId: '111111', clientSecret: 'CANARY_secret' },
    });
    expect(secret.json.error.details).toEqual([{ path: 'body.provider', code: 'not_supported' }]);
    const fake = await call(owner, {
      method: 'PUT',
      path: `/${FAKE_PROVIDER}/bot-token`,
      body: { botToken: TOKEN },
    });
    expect(fake.json.error.details).toEqual([{ path: 'params.provider', code: 'not_supported' }]);
  });

  it('stores the bot id and username, seals the token, and replaces it for the same bot only', async () => {
    const created = await saveToken(TOKEN);
    expect(created.status).toBe(200);
    expect(created.json).toMatchObject({
      provider: TELEGRAM,
      clientId: '111111',
      botUsername: 'first_bot',
      status: 'active',
    });
    expect(await openedToken()).toBe(TOKEN);

    const rotated = await saveToken(ROTATED);
    expect(rotated.status).toBe(200);
    expect(await openedToken()).toBe(ROTATED);

    const changed = await saveToken(OTHER_BOT);
    expect(changed.status).toBe(409);
    expect(changed.json.error.details).toEqual([{ path: 'body.botToken', code: 'bot_changed' }]);
    expect(await openedToken()).toBe(ROTATED);
  });

  it('binds the sealed token to its workspace, so it cannot open as an instance token', async () => {
    expect((await saveToken(TOKEN)).status).toBe(200);
    const moved = await root.withActor({ kind: 'cli' }, (trx) =>
      trx
        .updateTable('provider_apps')
        .set({ workspace_id: null })
        .where('provider', '=', TELEGRAM)
        .returning('id')
        .executeTakeFirstOrThrow(),
    );
    await expect(
      root.withActor({ kind: 'cli' }, (trx) =>
        loadProviderApp(trx, keyring, { id: moved.id }, { publicBaseUrl: BASE }),
      ),
    ).rejects.toThrow();
  });

  it('keeps every token out of responses, audit rows and logs', async () => {
    expect((await saveToken(TOKEN)).status).toBe(200);
    expect((await saveToken(ROTATED)).status).toBe(200);
    const id = await botAppId();
    const audits = await asOwner((trx) =>
      trx
        .selectFrom('audit_events')
        .select(['action', 'args_summary'])
        .where('resource_kind', '=', 'provider_app')
        .where('resource_id', '=', id)
        .orderBy('occurred_at')
        .execute(),
    );
    expect(audits.map((row) => row.action)).toEqual([
      'provider_app.registered',
      'provider_app.bot_token_replaced',
    ]);
    expect(JSON.stringify(audits)).not.toContain('CANARY');
    expect(lines.join('\n')).not.toContain('CANARY');
  });
});

it('refuses a token of a member who lost the role while the request waited', async () => {
  expect((await saveToken(TOKEN)).status).toBe(200);
  const { status } = await whileDemoted(root, workspaceId, () => saveToken(ROTATED, admin));
  expect(status).toBe(403);
  expect(await openedToken()).toBe(TOKEN);
});
