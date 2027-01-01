import { encodePublicId, type ProviderRuntime } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  app,
  asBroker,
  BASE,
  CODE,
  keyDeps,
  keyring,
  lines,
  owner,
  startConnect,
  stopConnect,
  workspaceId,
} from '../../access/channels/testing.ts';
import {
  activateKey,
  createKey,
  registerMetadataApp,
  registerSecretApp,
} from '../../actors/cli/provider-apps.ts';
import { requestAs, type TestRequest } from '../../base/http/testing.ts';
import { loadCredential } from '../../infrastructure/credentials/credential-store.ts';
import { FAKE_PROVIDER } from '../../steps/publish/testing.ts';
import {
  ACCESS,
  APP_SECRET,
  BOT_TOKEN,
  CLIENT_IDS,
  ENTRYWAY,
  MASTODON_HOST,
  networkOf,
  SCRIPTED_PROVIDERS,
} from './testing.ts';

let test: TestDatabase;

const unused: ProviderRuntime = {
  id: FAKE_PROVIDER,
  parseCredentials: (value) => value,
  connectStart: () => Promise.reject(new Error('not used')),
  connectFinish: () => Promise.reject(new Error('not used')),
  publish: () => Promise.reject(new Error('not used')),
};

async function call(method: TestRequest['method'], path: string, body?: unknown) {
  const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}${path}`;
  const response = await requestAs(app, { cookie: owner }, { method, url, body });
  const text = await response.text();
  expect(text).not.toContain('CANARY');
  return { status: response.status, json: text === '' ? null : JSON.parse(text) };
}

async function registerEveryApp(): Promise<void> {
  const deps = keyDeps();
  const bluesky = await registerMetadataApp(deps, 'bluesky', new URL(BASE));
  await activateKey(deps, bluesky, await createKey(deps, bluesky));
  for (const [provider, clientId] of Object.entries(CLIENT_IDS)) {
    const secrets =
      provider === 'discord_bot' ? { clientSecret: APP_SECRET, botToken: BOT_TOKEN } : APP_SECRET;
    await registerSecretApp(deps, provider, clientId, secrets);
  }
  const bot = await call('PUT', '/provider-apps/telegram/bot-token', { botToken: BOT_TOKEN });
  expect(bot.status).toBe(200);
}

async function connectByRedirect(provider: string): Promise<void> {
  const instance = provider === 'mastodon' ? { instance: MASTODON_HOST } : {};
  const started = await call('POST', '/channels/connect', { provider, ...instance });
  expect(started.status).toBe(200);
  const state = await stateOf(provider, started.json.authorizationUrl);
  const iss = provider === 'bluesky' ? { iss: ENTRYWAY } : {};
  const query = new URLSearchParams({ state, code: CODE, ...iss });
  const server = provider === 'mastodon' ? `/${MASTODON_HOST}` : '';
  const response = await app.request(`${BASE}/v1/oauth/${provider}/callback${server}?${query}`, {
    headers: { cookie: owner },
  });
  const location = new URL(response.headers.get('location') ?? '');
  expect(location.searchParams.get('error')).toBeNull();
  const offer = location.searchParams.get('pick');
  if (offer === null) return;
  const { json } = await call('GET', `/channels/selections/${offer}`);
  const accounts = json.items.map((item: { id: string }) => item.id);
  const confirmed = await call('POST', `/channels/selections/${offer}/confirm`, { accounts });
  expect(confirmed.status).toBe(200);
}

async function stateOf(provider: string, link: string): Promise<string> {
  const { searchParams } = new URL(link);
  return provider === 'bluesky' ? (pushedStates.at(-1) ?? '') : (searchParams.get('state') ?? '');
}

const pushedStates: string[] = [];

function saved(provider: string) {
  return asBroker(async (trx) => {
    const rows = await trx
      .selectFrom('social_accounts as a')
      .innerJoin('account_credentials as c', 'c.social_account_id', 'a.id')
      .select(['a.id', 'a.status', 'c.kind'])
      .select(sql<string>`to_jsonb(a)::text`.as('row'))
      .where('a.provider', '=', provider)
      .execute();
    expect(rows).toHaveLength(1);
    const [channel] = rows;
    if (channel === undefined) throw new Error('expected a channel');
    const ref = { workspaceId, socialAccountId: channel.id };
    const kind = channel.kind as Parameters<typeof loadCredential>[2]['kind'];
    const credential = await loadCredential(trx, keyring, { ...ref, kind });
    return { ...channel, value: credential?.value };
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  const extra = manifests.map((manifest) => {
    const runtime = runtimes.find(({ id }) => id === manifest.id);
    if (runtime === undefined) throw new Error(`no runtime for ${manifest.id}`);
    return { manifest, runtime };
  });
  await startConnect(test, unused, extra, (manifest) => {
    const network = networkOf(manifest);
    return {
      ...network,
      async request(input, init) {
        const body = typeof init?.body === 'string' ? new URLSearchParams(init.body) : null;
        if (String(input).endsWith('/oauth/par')) pushedStates.push(body?.get('state') ?? '');
        return await network.request(input, init);
      },
    };
  });
  await registerEveryApp();
});

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

describe('connecting through the broker', () => {
  it('has a scripted network for every provider', () => {
    expect(SCRIPTED_PROVIDERS).toEqual(manifests.map(({ id }) => id).sort());
  });

  it.each(SCRIPTED_PROVIDERS)(
    'connects %s, whose network repeats a secret in the name (SEC-08)',
    async (provider) => {
      if (provider === 'telegram') {
        const chat = { chat: '@news_chan' };
        expect((await call('POST', '/channels/connect/telegram', chat)).status).toBe(200);
      } else {
        await connectByRedirect(provider);
      }
      const channel = await saved(provider);
      expect(channel.status).toBe('active');
      expect(channel.row).toContain('[removed]');
      expect(channel.row).not.toContain('CANARY');
      const byBot = provider === 'telegram' || provider === 'discord_bot';
      if (!byBot) expect(JSON.stringify(channel.value)).toContain(ACCESS);
      expect((await call('GET', '/channels')).status).toBe(200);
      expect(lines.join('\n')).not.toContain('CANARY');
    },
  );
});
