import {
  type CoverContext,
  isProviderFailure,
  type ProviderError,
  type ProviderRuntime,
} from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  egressError,
  type ScriptedExchange,
  scriptedHttp,
  TEST_NOW,
  testBaseContext,
} from '../_kit/testing.ts';
import type { YoutubeCredentials } from './oauth.ts';
import { youtubeRuntime } from './runtime.ts';
import { googleError, TOKEN, VIDEO_ID } from './testing.ts';

const LIST = `https://www.googleapis.com/youtube/v3/videos?part=processingDetails%2Cstatus&id=${VIDEO_ID}`;
const SET = `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${VIDEO_ID}`;
const PICTURE = Uint8Array.from([0xff, 0xd8, 0xff]);

const listed = (uploadStatus: string, processingStatus?: string): ScriptedExchange => ({
  url: LIST,
  json: {
    items: [
      {
        id: VIDEO_ID,
        status: { uploadStatus },
        ...(processingStatus === undefined ? {} : { processingDetails: { processingStatus } }),
      },
    ],
  },
});
const READY = listed('processed', 'succeeded');
const accepted: ScriptedExchange = {
  method: 'POST',
  url: SET,
  json: { kind: 'youtube#thumbnailSetResponse' },
};
const refused = (status: number, reason: string) => googleError(status, reason, 'POST', SET);

interface Run {
  readonly sentMinutesAgo?: number;
  readonly picture?: () => Promise<Uint8Array>;
}

async function setCover(exchanges: readonly ScriptedExchange[], run: Run = {}) {
  const http = scriptedHttp(exchanges);
  const events: string[] = [];
  const ctx: CoverContext = {
    ...testBaseContext({
      ...http,
      request: (url, init) => {
        events.push(init?.method ?? 'GET');
        return http.request(url, init);
      },
    }),
    picture: run.picture ?? (async () => PICTURE),
    begin: async () => void events.push('begin'),
  };
  const runtime: ProviderRuntime<YoutubeCredentials> = youtubeRuntime as never;
  if (runtime.setCover === undefined) throw new Error('youtube sets no cover');
  const input = {
    account: { providerAccountId: 'UCabcdefghijklmnopqrstuv' },
    credentials: { accessToken: TOKEN, refreshToken: 'r' },
    app: { clientId: 'client-1', clientSecret: 's', publicBaseUrl: 'https://k.example.org' },
    remoteId: VIDEO_ID,
    sentAt: TEST_NOW.subtract({ minutes: run.sentMinutesAgo ?? 5 }),
    cover: { id: 'c1', sha256: 'a'.repeat(64), mime: 'image/jpeg', bytes: 3, aiGenerated: false },
  };
  const outcome = await runtime.setCover(ctx, input).then(
    (result) => ({ result, error: undefined }),
    (error: unknown): { result: undefined; error: ProviderError } => {
      if (isProviderFailure(error)) return { result: undefined, error: error.error };
      throw error;
    },
  );
  http.assertDone();
  return { ...outcome, events, calls: http.calls };
}

describe('youtube cover', () => {
  it('sends the picture once the video is processed, right after it said so', async () => {
    const { result, events, calls } = await setCover([READY, accepted]);
    expect(result).toEqual({ kind: 'set' });
    expect(events).toEqual(['GET', 'begin', 'POST']);
    expect(calls[1]).toMatchObject({
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'image/jpeg' },
      body: PICTURE,
    });
  });

  it.each([
    ['processed', undefined],
    ['processed', 'terminated'],
  ])(
    'goes by the upload status %s when the processing is no longer told (%s)',
    async (upload, processing) => {
      expect((await setCover([listed(upload, processing), accepted])).result).toEqual({
        kind: 'set',
      });
    },
  );

  it.each([
    [listed('uploaded', 'processing')],
    [listed('uploaded')],
    [listed('uploaded', 'terminated')],
  ])('sends nothing while the video is processed', async (exchange) => {
    const { result, events } = await setCover([exchange]);
    expect(result).toEqual({ kind: 'processing' });
    expect(events).toEqual(['GET']);
  });

  it.each([
    [listed('failed', 'failed'), 'failed'],
    [listed('uploaded', 'failed'), 'failed'],
    [listed('rejected', 'succeeded'), 'rejected'],
    [listed('deleted'), 'gone'],
  ])('says that there is no video to set it on', async (exchange, why) => {
    const { result, events } = await setCover([exchange]);
    expect(result).toEqual({ kind: 'no_video', why });
    expect(events).toEqual(['GET']);
  });

  it('waits for a new video that is not listed yet, and gives up on an older one', async () => {
    const empty = { url: LIST, json: { items: [] } };
    expect((await setCover([empty], { sentMinutesAgo: 14 })).result).toEqual({
      kind: 'processing',
    });
    expect((await setCover([empty], { sentMinutesAgo: 15 })).result).toEqual({
      kind: 'no_video',
      why: 'gone',
    });
  });

  it('starts nothing when the picture cannot be read', async () => {
    const picture = () => Promise.reject(new Error('damaged'));
    await expect(setCover([READY], { picture })).rejects.toThrow('damaged');
  });

  it.each([
    [403, 'forbidden', { kind: 'refused', why: 'not_allowed' }],
    [403, 'insufficientPermissions', { kind: 'refused', why: 'not_allowed' }],
    [400, 'invalidImage', { kind: 'refused', why: 'picture' }],
    [400, 'mediaBodyRequired', { kind: 'refused', why: 'picture' }],
    [413, 'uploadTooLarge', { kind: 'refused', why: 'picture' }],
    [404, 'videoNotFound', { kind: 'no_video', why: 'gone' }],
  ])('takes %i %s as the last word', async (status, reason, expected) => {
    expect((await setCover([READY, refused(status, reason)])).result).toEqual(expected);
  });

  it.each([
    [401, 'authError', { kind: 'auth_expired' }],
    [403, 'somethingNew', { kind: 'transient', detail: '403/somethingNew' }],
    [408, 'timeout', { kind: 'ambiguous', detail: '408/timeout' }],
    [503, 'backendError', { kind: 'ambiguous', detail: '503/backendError' }],
  ])('leaves %i %s for another try', async (status, reason, expected) => {
    expect((await setCover([READY, refused(status, reason)])).error).toEqual(expected);
  });

  it('waits for midnight in California when the quota is used up', async () => {
    const { error } = await setCover([READY, refused(403, 'quotaExceeded')]);
    expect(error).toEqual({
      kind: 'rate_limited',
      scope: 'app',
      resetAt: Temporal.Instant.from('2026-10-22T07:00:00Z'),
    });
  });

  it('waits an hour when the channel set too many covers, unless told otherwise', async () => {
    const limited = refused(429, 'uploadRateLimitExceeded');
    const at = (minutes: number) => ({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: TEST_NOW.add({ minutes }),
    });
    expect((await setCover([READY, limited])).error).toEqual(at(60));
    const told = { ...limited, headers: { 'retry-after': '7200' } };
    expect((await setCover([READY, told])).error).toEqual(at(120));
  });

  it('does not know whether it was set when the answer never comes', async () => {
    const lost = { method: 'POST', url: SET, error: egressError('timeout') };
    expect((await setCover([READY, lost])).error).toEqual({ kind: 'ambiguous', detail: 'timeout' });
  });

  it('is only asking when the list fails', async () => {
    const { error, events } = await setCover([{ url: LIST, error: egressError('timeout') }]);
    expect(error).toEqual({ kind: 'transient', detail: 'timeout' });
    expect(events).toEqual(['GET']);
  });
});
