import {
  type AccountMetrics,
  type AnalyticsInput,
  type AnalyticsResult,
  type BaseContext,
  isProviderFailure,
} from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { facebookRuntime } from '../facebook/runtime.ts';
import { instagramRuntime } from '../instagram/runtime.ts';
import { threadsRuntime } from '../threads/runtime.ts';
import { egressError, type ScriptedExchange, scriptedHttp, testBaseContext } from './testing.ts';

const POST = '1000000000001_2000000000002';
const MEDIA = '18000000000000009';

type Reader = (ctx: BaseContext, input: AnalyticsInput<never>) => Promise<AnalyticsResult>;

type Followers = (ctx: BaseContext, input: AnalyticsInput<never>) => Promise<AccountMetrics>;

interface Network {
  readonly read: Reader | undefined;
  readonly followers?: Followers | undefined;
  readonly id: string;
  readonly counts: unknown;
}

const NETWORKS: Readonly<Record<string, Network>> = {
  instagram: {
    read: instagramRuntime.analytics as Reader | undefined,
    followers: instagramRuntime.accountMetrics as Followers | undefined,
    id: MEDIA,
    counts: { like_count: 12, comments_count: 3 },
  },
  facebook: {
    read: facebookRuntime.analytics as Reader | undefined,
    id: POST,
    counts: { shares: { count: 1 } },
  },
  threads: {
    read: threadsRuntime.analytics as Reader | undefined,
    followers: threadsRuntime.accountMetrics as Followers | undefined,
    id: MEDIA,
    counts: undefined,
  },
};

const SCOPES = ['instagram_business_manage_insights', 'read_insights', 'threads_manage_insights'];

type Answer = Omit<ScriptedExchange, 'url'>;

const script = (answers: readonly Answer[]) =>
  scriptedHttp(answers.map((answer) => ({ url: /^https:\/\/graph\./, ...answer })));

function inputOf(id: string): AnalyticsInput<never> {
  const input = {
    app: { clientId: '1', clientSecret: 's', publicBaseUrl: 'https://k.example.org' },
    account: { providerAccountId: '1000000000001' },
    credentials: {
      userId: '1000000000001',
      accessToken: 'meta-token-canary',
      issuedAt: '2026-10-01T00:00:00Z',
      scopes: SCOPES,
    },
    remoteIds: [id],
    postTypes: {},
  };
  return input as unknown as AnalyticsInput<never>;
}

async function read(network: string, answers: readonly Answer[]) {
  const { read: analytics, id } = NETWORKS[network] ?? {};
  if (analytics === undefined || id === undefined) throw new Error(`${network} reads analytics`);
  const http = script(answers);
  const result = await analytics(testBaseContext(http), inputOf(id));
  http.assertDone();
  return { metrics: result.posts[id], failure: result.failed?.[id] };
}

async function kindOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (isProviderFailure(error)) return error.error.kind;
    throw error;
  }
  return 'none';
}

async function followersKind(network: string, answer: Answer): Promise<string> {
  const { followers, id } = NETWORKS[network] ?? {};
  if (followers === undefined || id === undefined) throw new Error(`${network} reads followers`);
  return await kindOf(followers(testBaseContext(script([answer])), inputOf(id)));
}

const PASSING = [
  ['code 1', { status: 400, json: { error: { code: 1 } } }],
  ['code 2', { status: 400, json: { error: { code: 2 } } }],
  ['a temporary block', { status: 400, json: { error: { code: 368 } } }],
  ['a server error', { status: 400, json: { error: { code: -1, error_subcode: 2207001 } } }],
  ['insights that are missing right now', { status: 400, json: { error: { code: 2_932_010 } } }],
  ...[3, 10, 100, 200, 283].map(
    (code) =>
      [
        `insights missing right now under code ${code}`,
        { status: 400, json: { error: { code, error_subcode: 2_932_010 } } },
      ] as const,
  ),
  ['a code nobody listed', { status: 400, json: { error: { code: 99_999 } } }],
  ['a timeout', { status: 408, text: '' }],
  ['a 425', { status: 425, text: '' }],
  ['a refusal that breaks off', { status: 400, text: '{"error":{"co' }],
  ['a connection that Kronaut blocks', { error: egressError('blocked_address') }],
  ['a page instead of an answer', { status: 200, text: '<html></html>' }],
] as const;

const FINAL = [
  ['a missing post', { status: 400, json: { error: { code: 100, error_subcode: 33 } } }],
  ['an unknown field', { status: 400, json: { error: { code: 100 } } }],
  ['a missing capability', { status: 400, json: { error: { code: 3 } } }],
  ['a missing Page permission', { status: 400, json: { error: { code: 283 } } }],
] as const;

const LOCKED = [
  ['a checkpoint', { status: 400, json: { error: { code: 190, error_subcode: 459 } } }],
  ['an unconfirmed user', { status: 400, json: { error: { code: 190, error_subcode: 464 } } }],
  ['a lost role', { status: 400, json: { error: { code: 190, error_subcode: 492 } } }],
] as const;

const cases = <T extends readonly (readonly [string, object])[]>(answers: T) =>
  Object.keys(NETWORKS).flatMap((network) =>
    answers.map(([why, answer]) => [network, why, answer as Answer] as const),
  );

describe('a read of post numbers at Meta', () => {
  it.each(cases(PASSING))('%s is tried again after %s', async (network, _why, answer) => {
    const { metrics, failure } = await read(network, [answer]);
    expect(metrics).toBeUndefined();
    expect(failure?.kind).toBe('transient');
  });

  it.each(cases(PASSING).filter(([network]) => network !== 'threads'))(
    '%s keeps its counts and writes no empty insight after %s',
    async (network, _why, answer) => {
      const { metrics, failure } = await read(network, [
        { json: NETWORKS[network]?.counts },
        answer,
      ]);
      expect(metrics).toBeDefined();
      expect(metrics).not.toHaveProperty('views');
      expect(failure?.kind).toBe('transient');
    },
  );

  it.each(cases(FINAL))('%s ends after %s', async (network, _why, answer) => {
    expect((await read(network, [answer])).failure?.kind).toBe('permanent');
  });

  it.each(cases(LOCKED))('%s stops the channel, not the post, after %s', async (...args) => {
    const [network, , answer] = args;
    const counts = NETWORKS[network]?.counts;
    const answers = counts === undefined ? [answer] : [{ json: counts }, answer];
    expect(await kindOf(read(network, [answer]))).toMatch(/^auth_/);
    expect(await kindOf(read(network, answers))).toMatch(/^auth_/);
  });

  it.each(['instagram', 'threads'])('%s takes the same answers for followers', async (network) => {
    for (const [, answer] of PASSING)
      expect(await followersKind(network, answer as Answer)).toBe('transient');
    for (const [, answer] of FINAL) expect(await followersKind(network, answer)).toBe('permanent');
  });

  it.each([2_874_008, 2_932_001, 2_932_003, 2_932_004, 2_932_005, 2_932_006, 2_932_007, 2_932_009])(
    'facebook has no insights for a post it answers with %i',
    async (code) => {
      const errors = [
        { code },
        ...[1, 2, 100, 99_999].map((of) => ({ code: of, error_subcode: code })),
      ];
      for (const error of errors) {
        const counts = { json: NETWORKS.facebook?.counts };
        const { metrics, failure } = await read('facebook', [
          counts,
          { status: 400, json: { error } },
        ]);
        expect(metrics).toMatchObject({ shares: 1, views: null, reach: null });
        expect(failure).toBeUndefined();
      }
    },
  );

  it('takes the codes 201 to 299 as a missing permission', async () => {
    const answer = { status: 400, json: { error: { code: 294 } } };
    for (const network of Object.keys(NETWORKS))
      expect((await read(network, [answer])).failure?.kind).toBe('permanent');
  });
});
