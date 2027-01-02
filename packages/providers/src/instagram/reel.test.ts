import type { CoverRef, MediaRef, ProviderState } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { type ScriptedExchange, scriptedHttp, testPublishContext } from '../_kit/testing.ts';
import { instagramManifest } from './manifest.ts';
import { instagramRuntime } from './runtime.ts';
import {
  createdAs,
  failureOf,
  form,
  graphError,
  input,
  MEDIA,
  main,
  PERMALINK,
  PUBLISH,
  permalink,
  publishes,
  quota,
  RECENT,
  SENT_AT,
  status,
} from './testing.ts';

const clip: MediaRef = {
  id: 'v1',
  sha256: 'b'.repeat(64),
  mime: 'video/mp4',
  bytes: 50_000_000,
  width: 1080,
  height: 1920,
  durationMs: 30_000,
  altText: 'A cat on a skateboard',
  aiGenerated: false,
};
const media = {
  v1: { url: 'https://media.example.org/v1?sig=s1', bytes: new Uint8Array([1]) },
  c1: { url: 'https://media.example.org/c1?sig=s2', bytes: new Uint8Array([2]) },
};

const cover: CoverRef = {
  id: 'c1',
  sha256: 'c'.repeat(64),
  mime: 'image/jpeg',
  bytes: 400_000,
  aiGenerated: false,
  atMs: 1_500,
};

const reel = (state: ProviderState = {}, refs: readonly MediaRef[] = [clip]) =>
  input('reel', [main('Skate #cats', refs)], state);

async function rejection(ref: MediaRef) {
  const http = scriptedHttp([]);
  const { ctx, checkpoints } = testPublishContext(http, media);
  const error = await failureOf(instagramRuntime.publish(ctx, reel({}, [ref])));
  expect(http.calls).toHaveLength(0);
  expect(checkpoints).toHaveLength(0);
  return error;
}

describe('instagram reel', () => {
  it('declares a single-video post type after carousel', () => {
    expect(instagramManifest.postTypes.map((type) => type.id)).toEqual([
      'image',
      'carousel',
      'reel',
    ]);
    expect(instagramManifest.postTypes.find((type) => type.id === 'reel')).toEqual({
      id: 'reel',
      delivery: 'api',
      steps: [
        { id: 'create_container', effect: 'private' },
        { id: 'publish_container', effect: 'public' },
      ],
      text: [{ counting: 'utf16', max: 2_200 }],
      maxHashtags: 30,
      maxMentions: 20,
      media: {
        minCount: 1,
        maxCount: 1,
        video: {
          mimes: ['video/mp4'],
          maxBytes: 300_000_000,
          minDurationMs: 3_000,
          maxDurationMs: 900_000,
          minAspect: { width: 1, height: 100 },
          maxAspect: { width: 10, height: 1 },
          cover: {
            mimes: ['image/jpeg'],
            maxBytes: 8_000_000,
            shows: [
              { width: 9, height: 16 },
              { width: 1, height: 1 },
            ],
          },
        },
        mixed: false,
        altText: { supported: false, required: false, maxLength: 0 },
        aiLabel: true,
      },
      async: { pollIntervalMs: 60_000, giveUpAfterMs: 1_200_000 },
      comment: {
        text: [{ counting: 'utf16', max: 2_200 }],
        steps: [{ id: 'create_comment', effect: 'public' }],
      },
    });
  });

  it('sends a REELS container shared to feed without alt text, then waits 60 s', async () => {
    const http = scriptedHttp([
      createdAs('17900000000000021'),
      status('17900000000000021', 'IN_PROGRESS'),
    ]);
    const { ctx, checkpoints, events } = testPublishContext(http, media);
    const longAlt = { ...clip, altText: 'x'.repeat(5_000), aiGenerated: true };
    expect(await instagramRuntime.publish(ctx, reel({}, [longAlt]))).toEqual({
      kind: 'pending',
      pollAfterMs: 60_000,
    });
    http.assertDone();
    expect(form(http.calls[0])).toEqual({
      media_type: 'REELS',
      video_url: media.v1.url,
      share_to_feed: 'true',
      caption: 'Skate #cats',
      is_ai_generated: 'true',
    });
    expect(checkpoints).toEqual([{ container: '17900000000000021' }]);
    expect(events.filter((event) => event.startsWith('step:'))).toEqual(['step:create_container']);
  });

  it.each([
    ['', false, {}],
    [' and labels the post when the cover is AI-made', true, { is_ai_generated: 'true' }],
  ])('sends the picture as the cover, never the time%s', async (_, aiGenerated, label) => {
    const http = scriptedHttp([
      createdAs('17900000000000021'),
      status('17900000000000021', 'IN_PROGRESS'),
    ]);
    const { ctx } = testPublishContext(http, media);
    await instagramRuntime.publish(ctx, reel({}, [{ ...clip, cover: { ...cover, aiGenerated } }]));
    expect(form(http.calls[0])).toEqual({
      media_type: 'REELS',
      video_url: media.v1.url,
      share_to_feed: 'true',
      cover_url: media.c1.url,
      caption: 'Skate #cats',
      ...label,
    });
  });

  it('rejects refs that are not a reel-sized video before any network call', async () => {
    const jpeg: MediaRef = { ...clip, mime: 'image/jpeg', bytes: 3 };
    const { durationMs: _, ...still } = clip;
    for (const [ref, code] of [
      [jpeg, 'video_required'],
      [still, 'video_required'],
      [{ ...clip, mime: 'video/quicktime' }, 'video_required'],
      [{ ...clip, bytes: 300_000_001 }, 'video_too_large'],
      [{ ...clip, durationMs: 2_999 }, 'video_too_short'],
      [{ ...clip, durationMs: 900_001 }, 'video_too_long'],
      [{ ...clip, width: 1, height: 101 }, 'aspect_ratio_unsupported'],
      [{ ...clip, cover: { ...cover, mime: 'image/png' } }, 'cover_type_unsupported'],
      [{ ...clip, cover: { ...cover, bytes: 8_000_001 } }, 'cover_too_large'],
      [{ ...clip, width: 1001, height: 100 }, 'aspect_ratio_unsupported'],
    ] as const) {
      expect(await rejection(ref)).toEqual({ kind: 'permanent', code });
    }
    expect(
      await failureOf(
        instagramRuntime.publish(
          testPublishContext(scriptedHttp([]), media).ctx,
          input('image', [main('x', [clip])]),
        ),
      ),
    ).toEqual({ kind: 'permanent', code: 'video_unsupported' });
  });

  it('recreates a container after upload error 2207053 and fails 2207026 as a format error', async () => {
    const run = async (state: ProviderState, exchanges: readonly ScriptedExchange[]) => {
      const http = scriptedHttp(exchanges);
      const context = testPublishContext(http, media);
      const outcome = await instagramRuntime
        .publish(context.ctx, reel(state))
        .catch((error: unknown) => failureOf(Promise.reject(error)));
      http.assertDone();
      return { outcome, checkpoints: context.checkpoints };
    };
    const fresh = await run({}, [
      createdAs('17900000000000021'),
      status('17900000000000021', 'ERROR', 'Error: 2207053'),
    ]);
    expect(fresh.outcome).toMatchObject({ kind: 'transient' });
    expect(fresh.checkpoints.at(-1)).toEqual({});

    const stale = await run({ container: '17900000000000021' }, [
      status('17900000000000021', 'ERROR', 'Error: 2207053'),
      createdAs('17900000000000022'),
      status('17900000000000022', 'IN_PROGRESS'),
    ]);
    expect(stale.outcome).toEqual({ kind: 'pending', pollAfterMs: 60_000 });
    expect(stale.checkpoints).toEqual([{}, { container: '17900000000000022' }]);

    const refused = await run({}, [{ ...createdAs('x'), ...graphError(-1, 2207053) }]);
    expect(refused.outcome).toMatchObject({ kind: 'transient' });

    const format = await run({ container: '17900000000000021' }, [
      status('17900000000000021', 'ERROR', 'Error: 2207026'),
    ]);
    expect(format.outcome).toEqual({
      kind: 'permanent',
      code: 'video_format_unsupported',
      detail: '2207026',
    });
    const called = await run({}, [{ ...createdAs('x'), ...graphError(352, 2207026) }]);
    expect(called.outcome).toEqual({
      kind: 'permanent',
      code: 'video_format_unsupported',
      detail: '352/2207026',
    });
  });

  it('publishes a finished reel and recovers the only video sent after it', async () => {
    const http = scriptedHttp([
      status('17900000000000021', 'FINISHED'),
      quota(0),
      publishes(),
      permalink,
    ]);
    const { ctx } = testPublishContext(http, media);
    expect(await instagramRuntime.publish(ctx, reel({ container: '17900000000000021' }))).toEqual({
      kind: 'published',
      remoteId: '18000000000000009',
      url: PERMALINK,
    });
    http.assertDone();

    const ours = {
      id: '18000000000000007',
      timestamp: '2026-10-21T12:00:04+0000',
      media_type: 'VIDEO',
      permalink: PERMALINK,
    };
    const others = [
      { id: '18000000000000006', timestamp: '2026-10-21T12:00:06+0000', media_type: 'IMAGE' },
      { id: '18000000000000005', timestamp: '2026-10-21T11:40:00+0000', media_type: 'VIDEO' },
    ];
    const published = reel({ container: '17900000000000021', sentAt: SENT_AT });
    const recover = (data: readonly object[]) =>
      scriptedHttp([status('17900000000000021', 'PUBLISHED'), { url: RECENT, json: { data } }]);
    const recovered = recover([ours, ...others]);
    expect(
      await instagramRuntime.publish(testPublishContext(recovered, media).ctx, published),
    ).toEqual({ kind: 'published', remoteId: '18000000000000007', url: PERMALINK });
    recovered.assertDone();
    expect(recovered.calls.map((call) => call.url)).not.toContain(MEDIA);

    const twoVideos = recover([ours, { ...ours, id: '18000000000000008' }]);
    const failure = await failureOf(
      instagramRuntime.publish(testPublishContext(twoVideos, media).ctx, published),
    );
    expect(failure).toMatchObject({ kind: 'ambiguous', detail: 'media_unrecovered' });
    expect(twoVideos.calls.map((call) => call.url)).not.toContain(MEDIA);
  });

  it('recovers a lone video only inside the send window and without alt text', async () => {
    const container = '17900000000000021';
    const sent = reel({ container, sentAt: SENT_AT });
    const recovered = async (data: readonly object[]) => {
      const http = scriptedHttp([status(container, 'PUBLISHED'), { url: RECENT, json: { data } }]);
      const outcome = await instagramRuntime
        .publish(testPublishContext(http, media).ctx, sent)
        .catch((error: unknown) => error);
      http.assertDone();
      expect(http.calls.map((call) => call.url)).not.toContain(PUBLISH);
      return outcome;
    };
    const video = (timestamp: string, extra: object = {}) => ({
      id: '18000000000000003',
      timestamp,
      media_type: 'VIDEO',
      ...extra,
    });
    for (const timestamp of ['2026-10-21T11:59:30+0000', '2026-10-21T12:02:00+0000']) {
      expect(await recovered([video(timestamp)])).toEqual({
        kind: 'published',
        remoteId: '18000000000000003',
      });
    }
    const unrecovered = { error: { kind: 'ambiguous', detail: 'media_unrecovered' } };
    for (const lone of [
      video('2026-10-21T11:59:29+0000'),
      video('2026-10-21T12:02:01+0000'),
      video('2026-10-21T12:00:04+0000', { alt_text: 'A dog' }),
      video('2026-10-21T12:00:04+0000', { timestamp: null }),
    ]) {
      expect(await recovered([lone])).toMatchObject(unrecovered);
    }
    const twoVideos = [
      video('2026-10-21T12:00:04+0000'),
      video('2026-10-21T12:05:00+0000', { id: '18000000000000004' }),
    ];
    expect(await recovered(twoVideos)).toMatchObject(unrecovered);

    const http = scriptedHttp([
      status(container, 'PUBLISHED'),
      { url: RECENT, json: { data: twoVideos } },
    ]);
    expect(await instagramRuntime.verify?.(testPublishContext(http, media).ctx, sent)).toEqual({
      kind: 'inconclusive',
    });
    http.assertDone();
  });

  it('never recovers a reel without a send time', async () => {
    const container = '17900000000000021';
    const http = scriptedHttp([status(container, 'PUBLISHED')]);
    const failure = await failureOf(
      instagramRuntime.publish(testPublishContext(http, media).ctx, reel({ container })),
    );
    expect(failure).toMatchObject({ kind: 'ambiguous', detail: 'media_unrecovered' });
    http.assertDone();
  });
});
