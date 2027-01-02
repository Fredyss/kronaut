import type { EgressRequest, EgressResponse, HttpClient } from '@kronaut/egress';

export const APP_SECRET = 'CANARY/app+secret=71';
export const BOT_TOKEN = '444444:CANARY_bot_token';
export const ACCESS = 'CANARY_access_9d1f';
const REFRESH = 'CANARY_refresh_4b';
const DID = 'did:plc:abcdefghijklmnopqrstuvwx';
const PDS = 'https://pds.example.net';
export const ENTRYWAY = 'https://bsky.social';
export const MASTODON_HOST = 'social.example.org';

// The network repeats the secret it just got in the name it answers with.
const ECHO = `Kronaut ${ACCESS}`;
export const GRAPH = 'https://graph.facebook.com/v26.0';
const DISCORD = 'https://discord.com/api';
const PAGE = { id: '71', name: ECHO, access_token: ACCESS, tasks: ['CREATE_CONTENT'] };

const token = (scope: string, more: object = {}) => ({
  access_token: ACCESS,
  refresh_token: REFRESH,
  token_type: 'bearer',
  expires_in: 3600,
  scope,
  ...more,
});

const authServer = {
  issuer: ENTRYWAY,
  authorization_endpoint: `${ENTRYWAY}/oauth/authorize`,
  pushed_authorization_request_endpoint: `${ENTRYWAY}/oauth/par`,
  token_endpoint: `${ENTRYWAY}/oauth/token`,
  token_endpoint_auth_methods_supported: ['none', 'private_key_jwt'],
  authorization_response_iss_parameter_supported: true,
};

type Answers = Readonly<Record<string, unknown>>;

function graphToken(clientId: string) {
  const scopes = ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'];
  return { data: { app_id: clientId, is_valid: true, scopes, expires_at: 0 } };
}

const BLUESKY: Answers = {
  [`GET ${ENTRYWAY}/.well-known/oauth-authorization-server`]: authServer,
  [`POST ${ENTRYWAY}/oauth/par`]: { request_uri: 'urn:ietf:params:oauth:request_uri:1' },
  [`POST ${ENTRYWAY}/oauth/token`]: token('atproto transition:generic', {
    token_type: 'DPoP',
    sub: DID,
  }),
  [`GET https://plc.directory/${DID}`]: {
    id: DID,
    alsoKnownAs: ['at://alice.example.com'],
    service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: PDS }],
  },
  [`GET ${PDS}/.well-known/oauth-protected-resource`]: {
    resource: PDS,
    authorization_servers: [ENTRYWAY],
  },
  [`GET ${PDS}/xrpc/com.atproto.repo.describeRepo`]: {
    handle: 'alice.example.com',
    handleIsCorrect: true,
  },
  [`GET ${PDS}/xrpc/com.atproto.repo.getRecord`]: { value: { displayName: ECHO } },
};

const MASTODON: Answers = {
  [`POST https://${MASTODON_HOST}/api/v1/apps`]: { client_id: 'm-1', client_secret: APP_SECRET },
  [`POST https://${MASTODON_HOST}/oauth/token`]: token('read write'),
  [`GET https://${MASTODON_HOST}/api/v1/accounts/verify_credentials`]: {
    id: '42',
    username: 'alice',
    display_name: ECHO,
  },
  [`GET https://${MASTODON_HOST}/api/v2/instance`]: {
    configuration: { statuses: { max_characters: 500 } },
  },
};

export const CLIENT_IDS: Readonly<Record<string, string>> = {
  discord: '123456789012345678',
  discord_bot: '123456789012345678',
  facebook: '1234567890',
  instagram: '1234567890',
  linkedin: 'linkedin1234',
  pinterest: '1234567',
  threads: '1234567890',
  tiktok: 'tiktokclient1234',
  x_com: 'x-client',
  youtube: '1234-abc.apps.googleusercontent.com',
};

const ANSWERS: Readonly<Record<string, Answers>> = {
  bluesky: BLUESKY,
  mastodon: MASTODON,
  discord: {
    [`POST ${DISCORD}/oauth2/token`]: token('webhook.incoming guilds', {
      webhook: { id: '11', token: ACCESS, channel_id: '12', guild_id: '13', name: ECHO },
    }),
    [`GET ${DISCORD}/v10/users/@me/guilds`]: [{ id: '13', name: ECHO }],
  },
  discord_bot: {
    [`POST ${DISCORD}/oauth2/token`]: token('bot', { guild: { id: '13', name: 'Guild' } }),
    [`GET ${DISCORD}/v10/users/@me`]: { id: '14' },
    [`GET ${DISCORD}/v10/guilds/13/channels`]: [{ id: '15', type: 0, name: BOT_TOKEN }],
  },
  facebook: {
    [`GET ${GRAPH}/oauth/access_token`]: { access_token: ACCESS },
    [`GET ${GRAPH}/me`]: { id: '70' },
    [`GET ${GRAPH}/me/accounts`]: { data: [PAGE] },
    [`GET ${GRAPH}/debug_token`]: graphToken(CLIENT_IDS.facebook ?? ''),
  },
  instagram: {
    'POST https://api.instagram.com/oauth/access_token': {
      access_token: ACCESS,
      permissions: 'instagram_business_basic,instagram_business_content_publish',
    },
    'GET https://graph.instagram.com/access_token': { access_token: ACCESS, expires_in: 5000 },
    'GET https://graph.instagram.com/v26.0/me': { user_id: '72', username: 'alice', name: ECHO },
  },
  linkedin: {
    'POST https://www.linkedin.com/oauth/v2/accessToken': token('openid profile w_member_social'),
    'GET https://api.linkedin.com/v2/userinfo': { sub: 'member-1', name: ECHO },
  },
  pinterest: {
    'POST https://api.pinterest.com/v5/oauth/token': token(
      'user_accounts:read,boards:read,boards:write,pins:read,pins:write',
    ),
    'GET https://api.pinterest.com/v5/user_account': {
      id: '73',
      username: 'alice',
      business_name: ECHO,
    },
    'GET https://api.pinterest.com/v5/boards': { items: [{ id: '74', name: ECHO }] },
  },
  telegram: {
    [`POST https://api.telegram.org/bot${BOT_TOKEN}/getMe`]: {
      ok: true,
      result: { id: 444_444, username: 'news_bot' },
    },
    [`POST https://api.telegram.org/bot${BOT_TOKEN}/getChat`]: {
      ok: true,
      result: { id: -100_123, type: 'channel', title: `News ${BOT_TOKEN}`, username: 'news_chan' },
    },
    [`POST https://api.telegram.org/bot${BOT_TOKEN}/getChatMember`]: {
      ok: true,
      result: { status: 'administrator', can_post_messages: true },
    },
  },
  threads: {
    'POST https://graph.threads.com/oauth/access_token': { access_token: ACCESS },
    'GET https://graph.threads.com/access_token': { access_token: ACCESS, expires_in: 5000 },
    'GET https://graph.threads.com/v1.0/me': { id: '75', username: 'alice', name: ECHO },
    'GET https://graph.threads.com/v1.0/debug_token': {
      data: { is_valid: true, scopes: ['threads_basic', 'threads_content_publish'] },
    },
  },
  tiktok: {
    'POST https://open.tiktokapis.com/v2/oauth/token/': token('user.info.basic,video.publish', {
      open_id: 'open-1',
    }),
    'GET https://open.tiktokapis.com/v2/user/info/': {
      data: { user: { open_id: 'open-1', display_name: ECHO } },
      error: { code: 'ok' },
    },
  },
  x_com: {
    'POST https://api.x.com/2/oauth2/token': token(
      'tweet.read tweet.write users.read media.write offline.access',
    ),
    'GET https://api.x.com/2/users/me': { data: { id: '76', username: 'alice', name: ECHO } },
  },
  youtube: {
    'POST https://oauth2.googleapis.com/token': token(
      'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
    ),
    'GET https://www.googleapis.com/youtube/v3/channels': {
      items: [{ id: 'UC1', snippet: { title: ECHO, customUrl: '@alice' } }],
    },
  },
};

export const SCRIPTED_PROVIDERS = Object.keys(ANSWERS).sort();

export function respond(url: string, answer: unknown): EgressResponse {
  const text = JSON.stringify(answer ?? { error: 'not_found' });
  return {
    status: answer === undefined ? 404 : 200,
    headers: new Headers({ 'content-type': 'application/json', 'dpop-nonce': 'nonce-1' }),
    url,
    redirected: false,
    bytes: async () => new TextEncoder().encode(text),
    text: async () => text,
    json: async () => JSON.parse(text),
    async *chunks() {
      yield new TextEncoder().encode(text);
    },
    discard() {},
  };
}

export function networkOf({ id }: { readonly id: string }): HttpClient {
  const answers = ANSWERS[id] ?? {};
  return {
    async request(input, init: EgressRequest = {}) {
      const { origin, pathname } = new URL(String(input));
      return respond(String(input), answers[`${init.method ?? 'GET'} ${origin}${pathname}`]);
    },
    fetch: () => Promise.reject(new Error('networks are asked with request()')),
  };
}
