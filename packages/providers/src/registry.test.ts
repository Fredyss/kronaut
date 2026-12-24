import { isChatRuntime } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { conformanceProblems } from './_kit/conformance.ts';
import { scriptedHttp, testBaseContext } from './_kit/testing.ts';
import { ENTRYWAY } from './bluesky/identity.ts';
import { authServer, clientKey, formOf, REDIRECT_URI, testApp } from './bluesky/testing.ts';
import { manifests } from './manifests.ts';
import { runtimes } from './runtime.ts';

const CONNECT_INPUT = {
  app: {
    clientId: 'client-1',
    clientSecret: 'secret-1',
    publicBaseUrl: 'https://kronaut.example.test/',
  },
  redirectUri: 'https://kronaut.example.test/v1/oauth/callback',
  state: 'state-1',
};

const CHECKED = '2026-11-30';

const DECLARED_SCOPES: readonly (readonly [string, readonly string[]])[] = [
  ['bluesky', ['atproto', 'transition:generic']],
  ['discord', ['webhook.incoming', 'guilds']],
  ['discord_bot', ['bot']],
  [
    'facebook',
    [
      'pages_show_list',
      'pages_manage_posts',
      'pages_read_engagement',
      'pages_manage_engagement',
      'read_insights',
    ],
  ],
  [
    'instagram',
    [
      'instagram_business_basic',
      'instagram_business_content_publish',
      'instagram_business_manage_comments',
      'instagram_business_manage_insights',
    ],
  ],
  ['linkedin', ['openid', 'profile', 'w_member_social']],
  ['mastodon', ['read:accounts', 'read:statuses', 'write:statuses', 'write:media']],
  ['pinterest', ['boards:read', 'boards:write', 'pins:read', 'pins:write', 'user_accounts:read']],
  [
    'threads',
    [
      'threads_basic',
      'threads_content_publish',
      'threads_manage_replies',
      'threads_manage_insights',
    ],
  ],
  ['tiktok', ['user.info.basic', 'video.publish']],
  ['x_com', ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access']],
  [
    'youtube',
    [
      'openid',
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.readonly',
    ],
  ],
];

const EXTRA_APP: Readonly<Record<string, object>> = {
  discord_bot: { botToken: 'bot-1' },
  mastodon: { instanceHost: 'mastodon.example' },
};

function runtimeOf(id: string) {
  const runtime = runtimes.find((entry) => entry.id === id);
  if (runtime === undefined) throw new Error(`no runtime for ${id}`);
  return runtime;
}

async function blueskyScope(): Promise<string> {
  const key = await clientKey('k-1');
  const http = scriptedHttp([
    authServer(ENTRYWAY),
    {
      method: 'POST',
      url: `${ENTRYWAY}/oauth/par`,
      status: 201,
      headers: { 'dpop-nonce': 'n1' },
      json: { request_uri: 'urn:ietf:params:oauth:request_uri:req-1', expires_in: 60 },
    },
  ]);
  await runtimeOf('bluesky').connectStart(testBaseContext(http), {
    app: testApp(key, [key.publicJwk]),
    redirectUri: REDIRECT_URI,
    state: 'state-1',
  });
  return formOf(http.calls.at(-1)?.body).get('scope') ?? '';
}

async function requestedScope(id: string): Promise<string> {
  if (id === 'bluesky') return blueskyScope();
  const { authorizationUrl } = await runtimeOf(id).connectStart(testBaseContext(scriptedHttp([])), {
    ...CONNECT_INPUT,
    app: { ...CONNECT_INPUT.app, ...EXTRA_APP[id] },
  });
  return new URL(authorizationUrl).searchParams.get('scope') ?? '';
}

describe('provider registry', () => {
  it('pairs every manifest with exactly one runtime', () => {
    const ids = (list: readonly { id: string }[]) => list.map((entry) => entry.id).sort();
    expect(ids(runtimes)).toEqual(ids(manifests));
    expect(new Set(ids(manifests)).size).toBe(manifests.length);
  });

  it('passes the conformance checks for every provider', () => {
    const problems = Object.fromEntries(
      manifests.map((manifest) => {
        const runtime = runtimes.find((entry) => entry.id === manifest.id);
        return [manifest.id, runtime ? conformanceProblems(manifest, runtime) : ['no runtime']];
      }),
    );
    for (const list of Object.values(problems)) expect(list).toEqual([]);
  });

  it('marks only pinterest and tiktok as manual-only', () => {
    const manualOnly = manifests.filter((manifest) => manifest.manualOnly === true);
    expect(manualOnly.map((manifest) => manifest.id)).toEqual(['pinterest', 'tiktok']);
  });

  it('names preset settings that its schema knows, and none for a network that asks for consent', () => {
    const presets = manifests.flatMap(({ id, presetSettings }) =>
      presetSettings === undefined ? [] : [[id, presetSettings]],
    );
    expect(Object.fromEntries(presets)).toEqual({
      discord: ['silent', 'pingEveryone'],
      discord_bot: ['silent', 'pingEveryone'],
      pinterest: ['boardId'],
      youtube: ['privacy', 'madeForKids'],
    });
    const samples = {
      silent: true,
      pingEveryone: true,
      boardId: '123',
      privacy: 'private',
      madeForKids: true,
    };
    for (const manifest of manifests) {
      for (const field of manifest.presetSettings ?? []) {
        const value = samples[field as keyof typeof samples];
        expect(manifest.settings.parse({ [field]: value })).toMatchObject({ [field]: value });
      }
    }
  });

  it('asks only tiktok for consent read against live account options', () => {
    const consent = manifests.filter((manifest) => manifest.consentSettings !== undefined);
    const live = runtimes.filter((runtime) => runtime.liveAccountOptions !== undefined);
    expect(consent.map((manifest) => manifest.id)).toEqual(['tiktok']);
    expect(live.map((runtime) => runtime.id)).toEqual(['tiktok']);
  });

  it('marks x_com as no-repeats and duplicate-text warning, and x_com and telegram as workspace apps', () => {
    const ids = (flag: 'noRepeats' | 'warnDuplicateText' | 'workspaceApps') =>
      manifests.filter((manifest) => manifest[flag] === true).map((manifest) => manifest.id);
    expect(ids('noRepeats')).toEqual(['x_com']);
    expect(ids('warnDuplicateText')).toEqual(['x_com']);
    expect(ids('workspaceApps')).toEqual(['telegram', 'x_com']);
  });

  it('connects only telegram by chat, through a workspace bot', () => {
    const chat = runtimes.filter((runtime) => isChatRuntime(runtime));
    expect(chat.map((runtime) => runtime.id)).toEqual(['telegram']);
    const manifest = manifests.find((entry) => entry.id === 'telegram');
    expect(manifest?.auth.kind).toBe('bot_token');
    expect(manifest?.workspaceApps).toBe(true);
  });

  it('declares setup caveats for exactly the providers with a setup limit', () => {
    const declared = manifests
      .filter((manifest) => manifest.setupCaveats !== undefined)
      .map((manifest) => [manifest.id, manifest.setupCaveats]);
    expect(declared).toEqual([
      [
        'facebook',
        [
          { kind: 'app_review', checked: CHECKED },
          { kind: 'business_verification', checked: CHECKED },
        ],
      ],
      [
        'instagram',
        [
          { kind: 'login_availability', checked: '2026-10-23' },
          { kind: 'app_review', checked: '2026-10-23' },
          { kind: 'business_verification', checked: '2026-10-23' },
        ],
      ],
      ['pinterest', [{ kind: 'trial_access', checked: CHECKED }]],
      ['threads', [{ kind: 'app_review', checked: CHECKED }]],
      ['tiktok', [{ kind: 'trial_access', checked: '2026-12-07' }]],
      ['x_com', [{ kind: 'paid_usage', checked: '2026-11-23' }]],
      [
        'youtube',
        [
          { kind: 'test_mode_token_expiry', checked: CHECKED },
          { kind: 'app_review', checked: CHECKED },
        ],
      ],
    ]);
  });

  it('declares the auth scopes of every provider that asks for scopes', () => {
    const declared = manifests
      .filter((manifest) => manifest.auth.scopes !== undefined)
      .map((manifest) => [manifest.id, manifest.auth.scopes]);
    expect(declared).toEqual(DECLARED_SCOPES);
  });

  it('asks for exactly the declared auth scopes in the consent request', async () => {
    const declaring = manifests.filter((manifest) => manifest.auth.scopes !== undefined);
    expect(declaring.map((manifest) => manifest.id)).toEqual(DECLARED_SCOPES.map(([id]) => id));
    for (const manifest of declaring) {
      const scope = await requestedScope(manifest.id);
      expect([manifest.id, scope.split(/[ ,]+/)]).toEqual([manifest.id, manifest.auth.scopes]);
    }
  });
});
