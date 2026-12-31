import type { AnalyticsInput, AnalyticsResult, BaseContext } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { facebookRuntime } from '../facebook/runtime.ts';
import { instagramRuntime } from '../instagram/runtime.ts';
import { threadsRuntime } from '../threads/runtime.ts';
import { type ScriptedExchange, scriptedHttp, testBaseContext } from './testing.ts';

const POST = '1000000000001_2000000000002';
const MEDIA = '18000000000000009';

type Reader = (ctx: BaseContext, input: AnalyticsInput<never>) => Promise<AnalyticsResult>;

interface Network {
  readonly read: Reader | undefined;
  readonly id: string;
  readonly counts: unknown;
}

const NETWORKS: Readonly<Record<string, Network>> = {
  instagram: {
    read: instagramRuntime.analytics as Reader | undefined,
    id: MEDIA,
    counts: { like_count: 12, comments_count: 3 },
  },
  facebook: {
    read: facebookRuntime.analytics as Reader | undefined,
    id: POST,
    counts: { shares: { count: 1 } },
  },
  threads: { read: threadsRuntime.analytics as Reader | undefined, id: MEDIA, counts: undefined },
};

const SCOPES = ['instagram_business_manage_insights', 'read_insights', 'threads_manage_insights'];

async function read(network: string, answers: readonly Omit<ScriptedExchange, 'url'>[]) {
  const { read: analytics, id } = NETWORKS[network] ?? {};
  if (analytics === undefined || id === undefined) throw new Error(`${network} reads analytics`);
  const http = scriptedHttp(answers.map((answer) => ({ url: /^https:\/\/graph\./, ...answer })));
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
  const result = await analytics(testBaseContext(http), input as unknown as AnalyticsInput<never>);
  http.assertDone();
  return { metrics: result.posts[id], failure: result.failed?.[id] };
}

const PASSING = [
  ['code 1', { status: 400, json: { error: { code: 1 } } }],
  ['code 2', { status: 400, json: { error: { code: 2 } } }],
  ['a temporary block', { status: 400, json: { error: { code: 368 } } }],
  ['a server error', { status: 400, json: { error: { code: -1, error_subcode: 2207001 } } }],
  ['a code nobody listed', { status: 400, json: { error: { code: 99_999 } } }],
  ['a timeout', { status: 408, text: '' }],
  ['a 425', { status: 425, text: '' }],
  ['a refusal that breaks off', { status: 400, text: '{"error":{"co' }],
  ['a page instead of an answer', { status: 200, text: '<html></html>' }],
] as const;

const FINAL = [
  ['a missing post', { status: 400, json: { error: { code: 100, error_subcode: 33 } } }],
  ['an unknown field', { status: 400, json: { error: { code: 100 } } }],
] as const;

const cases = <T extends readonly (readonly [string, object])[]>(answers: T) =>
  Object.keys(NETWORKS).flatMap((network) =>
    answers.map(
      ([why, answer]) => [network, why, answer as Omit<ScriptedExchange, 'url'>] as const,
    ),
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
});
