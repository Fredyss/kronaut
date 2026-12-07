import { isProviderFailure } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import {
  egressError,
  onlyAccount,
  type ScriptedExchange,
  scriptedHttp,
  TEST_NOW,
  testBaseContext,
} from '../_kit/testing.ts';
import { liveAccountOptions } from './creator.ts';
import { refreshAccess, revokeGrant } from './oauth.ts';
import { tiktokRuntime as runtime } from './runtime.ts';
import { API, CREATOR_URL, creatorInfo, envelope, REFRESH, TOKEN, tiktokError } from './testing.ts';

const TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const REVOKE_URL = 'https://open.tiktokapis.com/v2/oauth/revoke/';
const USER_URL = `${API}/user/info/?fields=open_id,display_name`;
const APP = {
  clientId: 'clientkey1',
  clientSecret: 'secret-1',
  publicBaseUrl: 'https://k.example.org',
};
const REDIRECT = 'https://k.example.org/v1/oauth/tiktok/callback';
const CREDENTIALS = { accessToken: TOKEN, refreshToken: REFRESH };

function token(extra: Record<string, unknown> = {}): ScriptedExchange {
  return {
    method: 'POST',
    url: TOKEN_URL,
    json: {
      access_token: 'act.new',
      expires_in: 86_400,
      open_id: 'open-id-1',
      refresh_token: 'rft.new',
      refresh_expires_in: 31_536_000,
      scope: 'user.info.basic,video.publish',
      token_type: 'Bearer',
      ...extra,
    },
  };
}

const oauthError = (error: string, status = 400, url = TOKEN_URL): ScriptedExchange => ({
  method: 'POST',
  url,
  status,
  json: { error, error_description: error, log_id: 'log-3' },
});

const user = (name = 'Kronaut Test', openId = 'open-id-1'): ScriptedExchange => ({
  url: USER_URL,
  json: envelope({ user: { open_id: openId, display_name: name } }),
});

function form(body: unknown): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(String(body)));
}

async function attempt<T>(
  exchanges: readonly ScriptedExchange[],
  call: (ctx: ReturnType<typeof testBaseContext>) => Promise<T>,
) {
  const http = scriptedHttp(exchanges);
  const outcome = await call(testBaseContext(http)).then(
    (result) => ({ result, error: undefined }),
    (error: unknown) => {
      if (isProviderFailure(error)) return { result: undefined, error: error.error };
      throw error;
    },
  );
  http.assertDone();
  return { ...outcome, calls: http.calls };
}

const finish = (
  exchanges: readonly ScriptedExchange[],
  params: Record<string, string> = { code: 'c-1', state: 's' },
) =>
  attempt(exchanges, (ctx) =>
    runtime.connectFinish(ctx, { app: APP, redirectUri: REDIRECT, pending: {}, params }),
  );

const refresh = (exchanges: readonly ScriptedExchange[]) =>
  attempt(exchanges, (ctx) =>
    refreshAccess(ctx, {
      app: APP,
      account: { providerAccountId: 'open-id-1' },
      credentials: CREDENTIALS,
    }),
  );

const revoke = (exchanges: readonly ScriptedExchange[]) =>
  attempt(exchanges, (ctx) =>
    revokeGrant(ctx, {
      app: APP,
      account: { providerAccountId: 'open-id-1' },
      credentials: CREDENTIALS,
    }),
  );

describe('tiktok connect', () => {
  it('sends the person to TikTok with the client key and comma-separated scopes, no PKCE', async () => {
    const start = await runtime.connectStart(testBaseContext(scriptedHttp([])), {
      app: APP,
      redirectUri: REDIRECT,
      state: 'state-1',
    });
    const url = new URL(start.authorizationUrl);
    expect(url.origin + url.pathname).toBe('https://www.tiktok.com/v2/auth/authorize/');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_key: 'clientkey1',
      response_type: 'code',
      scope: 'user.info.basic,video.publish',
      redirect_uri: REDIRECT,
      state: 'state-1',
    });
    expect(start.pending).toEqual({});
  });

  it('exchanges the code server side and names the account from user info', async () => {
    const { result, calls } = await finish([token(), user()]);
    expect(form(calls[0]?.body)).toEqual({
      client_key: 'clientkey1',
      client_secret: 'secret-1',
      code: 'c-1',
      grant_type: 'authorization_code',
      redirect_uri: REDIRECT,
    });
    expect(calls[1]?.headers).toEqual({ Authorization: 'Bearer act.new' });
    expect(onlyAccount(result ?? [])).toEqual({
      credentials: { accessToken: 'act.new', refreshToken: 'rft.new' },
      grantedScopes: ['user.info.basic', 'video.publish'],
      accessExpiresAt: TEST_NOW.add({ seconds: 86_400 }),
      refreshExpiresAt: TEST_NOW.add({ seconds: 31_536_000 }),
      providerAccountId: 'open-id-1',
      accountKind: 'account',
      displayName: 'Kronaut Test',
    });
  });

  it('falls back to the open id when the display name is blank', async () => {
    const { result } = await finish([token(), user('  ')]);
    expect(onlyAccount(result ?? []).displayName).toBe('open-id-1');
  });

  it.each([
    ['a missing video.publish grant', [token({ scope: 'user.info.basic' })], 'scope_missing'],
    ['user info for another account', [token(), user('x', 'open-id-2')], 'account_mismatch'],
  ] as const)('refuses %s', async (_, exchanges, code) => {
    const { error } = await finish(exchanges);
    expect(error).toMatchObject({ kind: 'permanent', code });
  });

  it('refuses a denied authorization without calling TikTok', async () => {
    const { error, calls } = await finish([], { error: 'access_denied', state: 's' });
    expect(error).toMatchObject({ kind: 'permanent', code: 'authorization_denied' });
    expect(calls).toHaveLength(0);
  });

  it.each([
    [
      'invalid_client',
      401,
      { kind: 'app_config', code: 'client_invalid', detail: 'invalid_client' },
    ],
    [
      'invalid_grant',
      400,
      { kind: 'permanent', code: 'code_exchange_failed', detail: 'invalid_grant' },
    ],
    ['temporarily_unavailable', 200, { kind: 'transient', detail: 'temporarily_unavailable' }],
  ] as const)('maps a token error %s', async (error, status, expected) => {
    const result = await finish([oauthError(error, status)]);
    expect(result.error).toEqual(expected);
  });
});

describe('tiktok refresh and revoke', () => {
  it('rotates the refresh token and trusts expires_in', async () => {
    const { result, calls } = await refresh([token({ expires_in: 7_200 })]);
    expect(form(calls[0]?.body)).toEqual({
      client_key: 'clientkey1',
      client_secret: 'secret-1',
      grant_type: 'refresh_token',
      refresh_token: REFRESH,
    });
    expect(result).toMatchObject({
      credentials: { accessToken: 'act.new', refreshToken: 'rft.new' },
      accessExpiresAt: TEST_NOW.add({ seconds: 7_200 }),
    });
  });

  it('reads a dead refresh token as revoked', async () => {
    const { error } = await refresh([oauthError('invalid_grant')]);
    expect(error).toEqual({ kind: 'auth_revoked' });
  });

  it('revokes the access token', async () => {
    const { calls } = await revoke([{ method: 'POST', url: REVOKE_URL, json: {} }]);
    expect(form(calls[0]?.body)).toEqual({
      client_key: 'clientkey1',
      client_secret: 'secret-1',
      token: TOKEN,
    });
  });

  it('refreshes and revokes again when the stored access token is refused', async () => {
    const { error, calls } = await revoke([
      oauthError('invalid_request', 400, REVOKE_URL),
      token(),
      { method: 'POST', url: REVOKE_URL, json: {} },
    ]);
    expect(error).toBeUndefined();
    expect(form(calls[2]?.body).token).toBe('act.new');
  });

  it('retries the revoke with the fresh token in place, since the old refresh token is spent', async () => {
    const { error, calls } = await revoke([
      oauthError('invalid_request', 400, REVOKE_URL),
      token(),
      oauthError('server_error', 500, REVOKE_URL),
      { method: 'POST', url: REVOKE_URL, json: {} },
    ]);
    expect(error).toBeUndefined();
    expect(calls.map((call) => form(call.body).token)).toEqual([
      CREDENTIALS.accessToken,
      undefined,
      'act.new',
      'act.new',
    ]);
  });

  it('fails for good when the fresh revoke keeps failing, so no retry reads the spent token as revoked', async () => {
    const { error, calls } = await revoke([
      oauthError('invalid_request', 400, REVOKE_URL),
      token(),
      { method: 'POST', url: REVOKE_URL, error: egressError('timeout') },
      oauthError('server_error', 500, REVOKE_URL),
      oauthError('rate_limit_exceeded', 429, REVOKE_URL),
    ]);
    expect(error).toEqual({ kind: 'permanent', code: 'revoke_failed', detail: 'transient' });
    expect(calls).toHaveLength(5);
  });

  it('fails for good, without a job retry, when the refresh itself fails transiently', async () => {
    const { error } = await revoke([
      oauthError('invalid_request', 400, REVOKE_URL),
      oauthError('server_error'),
    ]);
    expect(error).toEqual({ kind: 'permanent', code: 'revoke_failed', detail: 'transient' });
  });

  it('fails for good when the refresh connection drops, since TikTok may have rotated the token', async () => {
    const { error } = await revoke([
      oauthError('invalid_request', 400, REVOKE_URL),
      { method: 'POST', url: TOKEN_URL, error: egressError('timeout') },
    ]);
    expect(error).toEqual({ kind: 'permanent', code: 'revoke_failed', detail: 'transient' });
  });

  it('is done when the grant is already gone', async () => {
    const { error } = await revoke([
      oauthError('invalid_request', 400, REVOKE_URL),
      oauthError('invalid_grant'),
    ]);
    expect(error).toBeUndefined();
  });

  it('retries a revoke TikTok could not serve', async () => {
    const { error } = await revoke([oauthError('server_error', 500, REVOKE_URL)]);
    expect(error).toEqual({ kind: 'transient', detail: 'server_error' });
  });
});

describe('tiktok live account options', () => {
  const read = (exchanges: readonly ScriptedExchange[]) =>
    attempt(exchanges, (ctx) =>
      liveAccountOptions(ctx, {
        app: APP,
        account: { providerAccountId: 'open-id-1' },
        credentials: CREDENTIALS,
      }),
    );

  it('reads nickname, privacy options, disabled toggles and the duration cap live', async () => {
    const { result, calls } = await read([
      creatorInfo({
        privacy_level_options: [
          'FOLLOWER_OF_CREATOR',
          'MUTUAL_FOLLOW_FRIENDS',
          'SELF_ONLY',
          'NEW_LEVEL',
        ],
        duet_disabled: true,
        stitch_disabled: true,
        max_video_post_duration_sec: 180,
      }),
    ]);
    expect(calls[0]).toMatchObject({ method: 'POST', url: CREATOR_URL });
    expect(result).toEqual({
      nickname: 'Kronaut Test',
      avatarUrl: 'https://p16.tiktokcdn.example/avatar.jpeg',
      options: {
        privacyLevel: [
          { value: 'MUTUAL_FOLLOW_FRIENDS', label: 'MUTUAL_FOLLOW_FRIENDS' },
          { value: 'FOLLOWER_OF_CREATOR', label: 'FOLLOWER_OF_CREATOR' },
          { value: 'SELF_ONLY', label: 'SELF_ONLY' },
        ],
      },
      disabled: ['allowDuet', 'allowStitch'],
      maxVideoDurationSec: 180,
    });
  });

  it('drops an avatar that is not https', async () => {
    const { result } = await read([
      creatorInfo({ creator_avatar_url: 'http://p16.example/a.jpeg' }),
    ]);
    expect(result?.avatarUrl).toBeUndefined();
  });

  it('surfaces a refused read so the panel can say TikTok is unreachable', async () => {
    const { error } = await read([tiktokError(401, 'access_token_invalid', CREATOR_URL)]);
    expect(error).toEqual({ kind: 'auth_expired' });
  });
});
