import {
  encodePublicId,
  type LiveAccountOptions,
  ProviderFailure,
  type ProviderRuntime,
} from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setReviewState } from '../../../actors/cli/provider-apps.ts';
import { FAKE_PROVIDER } from '../../../steps/publish/testing.ts';
import {
  app,
  BASE,
  begin,
  CREDENTIALS,
  callback,
  connectedId,
  db,
  GRANT_TOKEN,
  keyDeps,
  owner,
  SYSTEM,
  startConnect,
  stopConnect,
  workspaceId,
} from '../testing.ts';
import { LIVE_OPTIONS_PER_MINUTE } from './live-options.ts';

let test: TestDatabase;
let channelId: string;
const live: (LiveAccountOptions | Error)[] = [];

const OPTIONS: LiveAccountOptions = {
  nickname: 'Studio',
  options: { privacyLevel: [{ value: 'SELF_ONLY', label: 'Only me' }] },
  disabled: ['allowComment'],
  maxVideoDurationSec: 600,
};

const runtime: ProviderRuntime = {
  id: FAKE_PROVIDER,
  parseCredentials: (value) => value,
  async connectStart(_ctx, input) {
    const url = new URL('https://fake.example.test/authorize');
    url.searchParams.set('state', input.state);
    return { authorizationUrl: url.toString(), pending: {} };
  },
  connectFinish: async () => [
    {
      providerAccountId: 'remote-live',
      accountKind: 'profile',
      displayName: 'Fake',
      credentials: CREDENTIALS,
      grantedScopes: ['write'],
      accessExpiresAt: Temporal.Now.instant().add({ hours: 1 }),
    },
  ],
  publish: () => Promise.reject(new Error('not used')),
  liveAccountOptions: async () => {
    const next = live.shift() ?? OPTIONS;
    if (next instanceof Error) throw next;
    return next;
  },
};

beforeAll(async () => {
  test = await startTestDatabase();
  await startConnect(test, runtime);
  channelId = encodePublicId('socialAccount', connectedId(await callback(await begin())));
});

beforeEach(async () => {
  await db.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('rate_buckets')
      .set((eb) => ({ tokens: eb.ref('capacity') }))
      .execute(),
  );
});

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

async function read(headers: Record<string, string> = { cookie: owner }): Promise<Response> {
  const workspace = encodePublicId('workspace', workspaceId);
  return await app.request(
    `${BASE}/v1/workspaces/${workspace}/channels/${channelId}/live-options`,
    {
      headers: { origin: BASE, ...headers },
    },
  );
}

describe('channels.live_options', () => {
  it("returns the account's live options", async () => {
    const response = await read();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      nickname: 'Studio',
      avatarUrl: null,
      options: OPTIONS.options,
      disabled: ['allowComment'],
      maxVideoDurationSec: 600,
      appReviewed: false,
    });
  });

  it("says when the server's app passed the network's review", async () => {
    await setReviewState(keyDeps(), FAKE_PROVIDER, 'approved');
    const body = (await (await read()).json()) as { appReviewed: boolean };
    await setReviewState(keyDeps(), FAKE_PROVIDER, 'unknown');
    expect(body.appReviewed).toBe(true);
  });

  it('is session only', async () => {
    expect((await read({ authorization: `Bearer ${GRANT_TOKEN}` })).status).toBe(401);
  });

  it.each([
    ['the network fails', new ProviderFailure({ kind: 'transient', detail: 'down' })],
    ['the read throws something else', new TypeError('unexpected shape')],
  ])('answers 503 when %s', async (_, failure) => {
    live.push(failure);
    const response = await read();
    expect(response.status).toBe(503);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('unavailable');
  });

  it('limits reads per account', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < LIVE_OPTIONS_PER_MINUTE + 2; i += 1) statuses.push((await read()).status);
    expect(statuses.slice(0, LIVE_OPTIONS_PER_MINUTE)).not.toContain(429);
    expect(statuses).toContain(429);
  });
});
