import {
  type ChatRuntime,
  type ConnectedAccount,
  decodePublicId,
  encodePublicId,
  ProviderFailure,
  type ProviderManifest,
} from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { openTransactions, requestAs } from '../../../base/http/testing.ts';
import { loadCredential } from '../../../infrastructure/credentials/credential-store.ts';
import { FAKE_PROVIDER, fakeManifest } from '../../../steps/publish/testing.ts';
import { auditsAbout } from '../../audit/testing.ts';
import {
  admin,
  app,
  asBroker,
  asOwner,
  BASE,
  db,
  GRANT_TOKEN,
  keyring,
  lines,
  owner,
  setAdminRole,
  start,
  startConnect,
  stopConnect,
  workspaceId,
} from '../testing.ts';

const TELEGRAM = 'telegram';
const TOKEN = '444444:CANARY_connect_token';
const REFUSALS: Readonly<Record<string, string>> = {
  '@nowhere': 'chat_not_found',
  '@some_group': 'not_a_channel',
  '@no_rights': 'bot_not_admin',
};

let test: TestDatabase;
let whileAsking: () => Promise<void> = async () => undefined;
let title = 'Kronaut News';
let withoutBot: Awaited<ReturnType<typeof connect>>;
const seenTokens: (string | undefined)[] = [];
const openDuringCall: number[] = [];

const manifest: ProviderManifest = {
  ...fakeManifest,
  id: TELEGRAM,
  workspaceApps: true,
  auth: { connect: 'chat', kind: 'bot_token', refresh: 'none', warnLeadMs: 0 },
};

function channel(botId: string): ConnectedAccount<unknown> {
  return {
    credentials: { chatId: '-1001234567890', botId },
    grantedScopes: [],
    providerAccountId: '-1001234567890',
    accountKind: 'channel',
    displayName: title,
    handle: '@kronaut_news',
    profileUrl: 'https://t.me/kronaut_news',
  };
}

const runtime: ChatRuntime = {
  id: TELEGRAM,
  parseCredentials: (value) => value,
  connectStart: () => Promise.reject(new Error('not used')),
  connectFinish: () => Promise.reject(new Error('not used')),
  publish: () => Promise.reject(new Error('not used')),
  identifyBot: async () => ({ id: '444444', username: 'news_bot' }),
  async connectChat(_ctx, { app: bot, chat }) {
    seenTokens.push(bot.botToken);
    openDuringCall.push(await openTransactions(db));
    await whileAsking();
    if (chat === '@disabled_meanwhile') await setAppStatus('disabled');
    const refused = REFUSALS[chat];
    if (refused !== undefined) throw new ProviderFailure({ kind: 'permanent', code: refused });
    if (chat === '@revoked') {
      throw new ProviderFailure({ kind: 'app_config', code: 'bot_token_invalid' });
    }
    return channel(bot.clientId);
  },
};

const PATH = () =>
  `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/channels/connect/telegram`;

async function connect(chat: string, cookie = owner) {
  const response = await requestAs(
    app,
    { cookie },
    { method: 'POST', url: PATH(), body: { chat } },
  );
  const text = await response.text();
  expect(text).not.toContain('CANARY');
  return { status: response.status, json: JSON.parse(text) };
}

async function registerBot(): Promise<void> {
  const response = await requestAs(
    app,
    { cookie: owner },
    {
      method: 'PUT',
      url: `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/provider-apps/${TELEGRAM}/bot-token`,
      body: { botToken: TOKEN },
    },
  );
  expect(response.status).toBe(200);
}

async function setAppStatus(status: string): Promise<void> {
  const updated = await asBroker((trx) =>
    trx
      .updateTable('provider_apps')
      .set({ status })
      .where('provider', '=', TELEGRAM)
      .returning('id')
      .execute(),
  );
  expect(updated).toHaveLength(1);
}

function telegramApp() {
  return asOwner((trx) =>
    trx
      .selectFrom('provider_apps')
      .select(['id', 'status'])
      .where('provider', '=', TELEGRAM)
      .executeTakeFirstOrThrow(),
  );
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startConnect(test, { ...runtime, id: FAKE_PROVIDER }, [{ manifest, runtime }]);
  withoutBot = await connect('@kronaut_news');
});

beforeEach(registerBot);

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

describe('telegram channel connect', () => {
  it('connects nothing when the bot is disabled during the call', async () => {
    const answer = await connect('@disabled_meanwhile');
    expect(answer.status).toBe(422);
    expect(answer.json.error.details).toEqual([{ path: 'body', code: 'app_config' }]);
  });

  it('connects nothing for a person who lost the right during the call', async () => {
    const channels = () =>
      asOwner((trx) => trx.selectFrom('social_accounts').selectAll().execute());
    const before = await channels();
    title = 'Changed meanwhile';
    whileAsking = () => setAdminRole('viewer');
    try {
      expect((await connect('@kronaut_news', admin)).status).toBe(403);
    } finally {
      whileAsking = async () => undefined;
      title = 'Kronaut News';
      await setAdminRole('admin');
    }
    expect(await channels()).toEqual(before);
  });

  it('asks the network before its transaction opens', async () => {
    openDuringCall.length = 0;
    expect((await connect('@kronaut_news')).status).toBe(200);
    expect(openDuringCall).toEqual([0]);
  });

  it('needs the workspace bot, a session, and never takes the OAuth path', async () => {
    expect(withoutBot.status).toBe(422);
    expect(withoutBot.json.error.details).toEqual([{ path: 'body', code: 'app_config' }]);
    const keyed = await requestAs(
      app,
      { bearer: GRANT_TOKEN },
      { method: 'POST', url: PATH(), body: { chat: '@kronaut_news' } },
    );
    expect(keyed.status).toBe(401);
    expect((await start({ cookie: owner }, undefined, TELEGRAM)).status).toBe(404);
  });

  it('saves the channel with only ids in the credential, and updates it on a reconnect', async () => {
    const first = await connect('@kronaut_news');
    expect(first.status).toBe(200);
    const [publicId] = first.json.connected as string[];
    const id = decodePublicId('socialAccount', publicId ?? '') ?? '';
    title = 'Kronaut News Daily';
    const again = await connect('@kronaut_news');
    expect(again.json.connected).toEqual([publicId]);
    expect(seenTokens.at(-1)).toBe(TOKEN);

    const saved = await asBroker(async (trx) => ({
      account: await trx
        .selectFrom('social_accounts as a')
        .innerJoin('provider_apps as p', 'p.id', 'a.provider_app_id')
        .select(['a.display_name', 'a.handle', 'p.client_id'])
        .where('a.id', '=', id)
        .executeTakeFirstOrThrow(),
      credential: await loadCredential(trx, keyring, {
        workspaceId,
        socialAccountId: id,
        kind: 'bot_token',
      }),
    }));
    expect(saved.account).toEqual({
      display_name: 'Kronaut News Daily',
      handle: '@kronaut_news',
      client_id: '444444',
    });
    expect(saved.credential?.value).toEqual({ chatId: '-1001234567890', botId: '444444' });
  });

  it.each(Object.entries(REFUSALS))('refuses %s with %s', async (chat, code) => {
    const refused = await connect(chat);
    expect(refused.status).toBe(422);
    expect(refused.json.error.details).toEqual([{ path: 'body.chat', code }]);
  });

  it('marks the bot misconfigured when Telegram refuses its token', async () => {
    const { id } = await telegramApp();
    const audits = () => asOwner((trx) => auditsAbout(trx, id));
    const before = await audits();
    const revoked = await connect('@revoked');
    expect(revoked.json.error.details).toEqual([{ path: 'body', code: 'app_config' }]);
    expect((await telegramApp()).status).toBe('misconfigured');
    expect((await audits()).slice(before.length)).toEqual([
      expect.objectContaining({
        action: 'provider_app.misconfigured',
        workspace_id: workspaceId,
        actor_kind: 'system',
        surface: 'ui',
        error_code: 'bot_token_invalid',
        request_id: expect.any(String),
      }),
    ]);
    const blocked = await connect('@kronaut_news');
    expect(blocked.json.error.details).toEqual([{ path: 'body', code: 'app_config' }]);
  });

  it('keeps the bot token out of logs and audit rows', async () => {
    expect((await connect('@kronaut_news')).status).toBe(200);
    await connect('@revoked');
    const audits = await asOwner((trx) =>
      trx.selectFrom('audit_events').select(['action', 'args_summary']).execute(),
    );
    expect(audits.map((row) => row.action)).toContain('channel.connected');
    expect(JSON.stringify(audits)).not.toContain('CANARY');
    expect(lines.join('\n')).not.toContain('CANARY');
  });
});
