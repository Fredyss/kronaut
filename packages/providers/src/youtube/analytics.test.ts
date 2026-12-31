import { isProviderFailure, type ProviderError } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import {
  egressError,
  type ScriptedExchange,
  scriptedHttp,
  testBaseContext,
} from '../_kit/testing.ts';
import { youtubeRuntime } from './runtime.ts';
import { googleError, REFRESH, TOKEN } from './testing.ts';

const CHANNEL_ID = 'UCabcdefghijklmnopqrstuv';
const STATS = 'https://www.googleapis.com/youtube/v3/videos:batchGetStats?part=statistics&id=';
const REPORTS = /^https:\/\/youtubeanalytics\.googleapis\.com\/v2\/reports\?/;
const CHANNELS = 'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true';
const base = {
  app: { clientId: 'client-1', clientSecret: 's', publicBaseUrl: 'https://k.example.org' },
  account: { providerAccountId: CHANNEL_ID },
  credentials: { accessToken: TOKEN, refreshToken: REFRESH },
};

const video = (index: number) => `vid_${String(index).padStart(7, '0')}`;

async function caught(promise: Promise<unknown>): Promise<ProviderError> {
  try {
    await promise;
  } catch (error) {
    if (isProviderFailure(error)) return error.error;
    throw error;
  }
  throw new Error('expected a provider failure');
}

const COLUMNS = ['video', 'estimatedMinutesWatched', 'averageViewDuration'];

function watched(...rows: readonly (readonly unknown[])[]): ScriptedExchange {
  const columnHeaders = COLUMNS.map((name) => ({ name }));
  return { url: REPORTS, json: { kind: 'youtubeAnalytics#resultTable', columnHeaders, rows } };
}

async function analytics(exchanges: readonly ScriptedExchange[], remoteIds: readonly string[]) {
  const http = scriptedHttp(exchanges);
  if (youtubeRuntime.analytics === undefined) throw new Error('youtube reads analytics');
  const result = await youtubeRuntime.analytics(testBaseContext(http), {
    ...base,
    remoteIds,
    postTypes: {},
  });
  http.assertDone();
  return { result, calls: http.calls };
}

function accountMetrics(exchanges: readonly ScriptedExchange[]) {
  const http = scriptedHttp(exchanges);
  if (youtubeRuntime.accountMetrics === undefined) throw new Error('youtube reads followers');
  return youtubeRuntime.accountMetrics(testBaseContext(http), base);
}

describe('youtube analytics', () => {
  it('reads string counts in chunks of 50 with the bearer token', async () => {
    const ids = Array.from({ length: 51 }, (_, index) => video(index));
    const stats = (id: string) => ({
      id,
      statistics: { viewCount: '1200', likeCount: '34', commentCount: '5' },
    });
    const { result, calls } = await analytics(
      [
        {
          url: `${STATS}${ids.slice(0, 50).join(',')}`,
          json: { items: ids.slice(0, 50).map(stats) },
        },
        watched([video(3), 42, 61]),
        { url: `${STATS}${ids[50]}`, json: { items: [{ id: ids[50], statistics: {} }] } },
        { url: REPORTS, json: { columnHeaders: [] } },
      ],
      [...ids, video(0)],
    );
    expect(calls[0]?.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
    expect(result.posts[video(3)]).toEqual({
      views: 1200,
      likes: 34,
      comments: 5,
      watch_ms: 2_520_000,
      avg_watch_ms: 61_000,
    });
    expect(result.posts[video(50)]).toEqual({
      views: null,
      likes: null,
      comments: null,
      watch_ms: null,
      avg_watch_ms: null,
    });
    expect(result.failed).toBeUndefined();
    expect(result.apiVersion).toBe('v3, analytics v2');
  });

  it('asks YouTube Analytics for the videos it read, from their first day to today', async () => {
    const { calls } = await analytics(
      [
        { url: `${STATS}a1,b2,c3`, json: { items: [{ id: 'a1' }, { id: 'c3' }] } },
        watched(['a1', 3, 12.6]),
      ],
      ['a1', 'b2', 'c3'],
    );
    const { searchParams } = new URL(calls[1]?.url ?? '');
    expect(Object.fromEntries(searchParams)).toEqual({
      ids: 'channel==MINE',
      startDate: '2005-02-14',
      endDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      dimensions: 'video',
      metrics: 'estimatedMinutesWatched,averageViewDuration',
      filters: 'video==a1,c3',
      sort: '-estimatedMinutesWatched',
      maxResults: '2',
    });
    expect(calls[1]?.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
  });

  it('leaves a video without a row unknown, never 0, and keeps a fraction to the millisecond', async () => {
    const { result } = await analytics(
      [
        { url: `${STATS}a1,b2`, json: { items: [{ id: 'a1' }, { id: 'b2' }] } },
        watched(['a1', 3, 12.6]),
      ],
      ['a1', 'b2'],
    );
    expect(result.posts.a1).toMatchObject({ watch_ms: 180_000, avg_watch_ms: 12_600 });
    expect(result.posts.b2).toMatchObject({ watch_ms: null, avg_watch_ms: null });
  });

  it.each([
    ['unknown when the average shows that somebody watched', 9, null, 9000],
    ['0 when nobody watched', 0, 0, 0],
  ])('takes a total of 0 minutes as %s', async (_case, seconds, watch_ms, avg_watch_ms) => {
    const { result } = await analytics(
      [{ url: `${STATS}a1`, json: { items: [{ id: 'a1' }] } }, watched(['a1', 0, seconds])],
      ['a1'],
    );
    expect(result.posts.a1).toMatchObject({ watch_ms, avg_watch_ms });
  });

  it.each([
    ['the API is switched off', { status: 403, json: { error: { status: 'PERMISSION_DENIED' } } }],
    [
      'its quota is spent',
      { status: 403, json: { error: { errors: [{ reason: 'quotaExceeded' }] } } },
    ],
    ['it refuses the token', { status: 401, json: {} }],
    ['it refuses the query', { status: 400, json: {} }],
    ['it answers something else', { json: { nope: true } }],
  ])('keeps the counts and asks for no other try when %s', async (_why, answer) => {
    const { result } = await analytics(
      [
        { url: `${STATS}a1`, json: { items: [{ id: 'a1', statistics: { viewCount: '9' } }] } },
        { url: REPORTS, ...answer },
      ],
      ['a1'],
    );
    expect(result.posts).toEqual({ a1: { views: 9, likes: null, comments: null } });
    expect(result.failed).toBeUndefined();
  });

  it.each([
    ['the rate limit is hit', { status: 429, json: {} }],
    ['it is down', { status: 503, json: {} }],
    ['the connection breaks', { error: egressError('timeout') }],
    [
      'Google limits the rate with a 403',
      { status: 403, json: { error: { errors: [{ reason: 'rateLimitExceeded' }] } } },
    ],
    [
      'Google limits the rate of one user with a 403',
      { status: 403, json: { error: { errors: [{ reason: 'userRateLimitExceeded' }] } } },
    ],
    [
      'too many requests run at once',
      { status: 403, json: { error: { errors: [{ reason: 'concurrentLimitExceeded' }] } } },
    ],
    [
      'the whole API is over its limit',
      { status: 403, json: { error: { errors: [{ reason: 'servingLimitExceeded' }] } } },
    ],
  ])('keeps the counts and asks for another try when %s', async (_why, answer) => {
    const { result } = await analytics(
      [
        { url: `${STATS}a1`, json: { items: [{ id: 'a1', statistics: { viewCount: '9' } }] } },
        { url: REPORTS, ...answer },
      ],
      ['a1'],
    );
    expect(result.posts).toEqual({ a1: { views: 9, likes: null, comments: null } });
    expect(result.failed).toMatchObject({ a1: { kind: 'transient' } });
  });

  it('retries a failed or missing video and refuses an id that is not URL-safe', async () => {
    const { result } = await analytics(
      [
        {
          url: `${STATS}a1,b2,c3`,
          json: {
            items: [{ id: 'a1', statistics: { viewCount: '12x', likeCount: '99999999999999999' } }],
            summary: { failedVideoIds: ['b2'] },
          },
        },
        watched(),
      ],
      ['a1', 'b2', 'c3', 'x/../y'],
    );
    expect(result.posts).toEqual({
      a1: { views: null, likes: null, comments: null, watch_ms: null, avg_watch_ms: null },
    });
    expect(result.failed).toEqual({
      b2: { kind: 'transient', detail: 'not_in_response' },
      c3: { kind: 'transient', detail: 'not_in_response' },
      'x/../y': { kind: 'permanent', code: 'remote_id_invalid' },
    });
  });

  it('never ends the pulls of every video in a chunk because the whole request failed', async () => {
    for (const status of [400, 403, 404]) {
      const { result } = await analytics(
        [{ url: `${STATS}a1,b2`, status, json: {} }],
        ['a1', 'b2'],
      );
      expect(result.failed?.a1?.kind).toBe('transient');
      expect(result.failed?.b2?.kind).toBe('transient');
    }
  });

  it('stops the channel on spent quota or a dead token', async () => {
    const quota = googleError(403, 'quotaExceeded', 'GET', `${STATS}a1`);
    expect(await caught(analytics([quota], ['a1']))).toMatchObject({
      kind: 'rate_limited',
      scope: 'app',
    });
    const dead = { url: `${STATS}a1`, status: 401, json: {} };
    expect(await caught(analytics([dead], ['a1']))).toEqual({ kind: 'auth_expired' });
  });

  it('reads subscribers and the current profile of its own channel', async () => {
    const metrics = await accountMetrics([
      {
        url: CHANNELS,
        json: {
          items: [
            { id: 'UCzzzzzzzzzzzzzzzzzzzzzz', snippet: { title: 'Other' } },
            {
              id: CHANNEL_ID,
              snippet: { title: ' Renamed ', customUrl: '@renamed' },
              statistics: { subscriberCount: '12300', hiddenSubscriberCount: false },
            },
          ],
        },
      },
    ]);
    expect(metrics).toEqual({
      followers: 12_300,
      apiVersion: 'v3',
      profile: {
        displayName: 'Renamed',
        handle: '@renamed',
        profileUrl: `https://www.youtube.com/channel/${CHANNEL_ID}`,
      },
    });
  });

  it('tries the followers again after a limit of the moment, not after a refusal', async () => {
    const kindAfter = async (reason: string) =>
      (await caught(accountMetrics([googleError(403, reason, 'GET', CHANNELS)]))).kind;
    expect(await kindAfter('rateLimitExceeded')).toBe('transient');
    expect(await kindAfter('userRateLimitExceeded')).toBe('transient');
    expect(await kindAfter('forbidden')).toBe('permanent');
  });

  it('reports a hidden count as unknown and a missing channel as permanent', async () => {
    const hidden = await accountMetrics([
      {
        url: CHANNELS,
        json: {
          items: [
            {
              id: CHANNEL_ID,
              snippet: {},
              statistics: { subscriberCount: '0', hiddenSubscriberCount: true },
            },
          ],
        },
      },
    ]);
    expect(hidden.followers).toBeNull();
    expect(hidden.profile?.displayName).toBe(CHANNEL_ID);
    expect(await caught(accountMetrics([{ url: CHANNELS, json: {} }]))).toEqual({
      kind: 'permanent',
      code: 'channel_missing',
    });
  });
});
