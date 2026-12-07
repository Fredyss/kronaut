import { describe, expect, it } from 'vitest';
import { assertPublicSendOrder, egressError, TEST_NOW } from '../_kit/testing.ts';
import { CHUNK_BYTES } from './chunks.ts';
import { tiktokManifest } from './manifest.ts';
import {
  CONSENT,
  CREATOR_URL,
  chunk,
  creatorInfo,
  INIT_URL,
  initialized,
  json,
  PUBLISH_ID,
  run,
  SENT_AT,
  TOKEN,
  tiktokError,
  UPLOAD_URL,
} from './testing.ts';

const publish = (exchanges: Parameters<typeof run>[1], options?: Parameters<typeof run>[2]) =>
  run('publish', exchanges, options);

const sent = { publishId: PUBLISH_ID, sentAt: SENT_AT };

describe('tiktok publish', () => {
  it('re-reads creator_info, inits a FILE_UPLOAD direct post, then uploads after the write-ahead marker', async () => {
    const { result, calls, checkpoints, events } = await publish([
      creatorInfo(),
      initialized(),
      chunk(201),
    ]);
    expect(result).toEqual({ kind: 'pending', pollAfterMs: 30_000 });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      url: CREATOR_URL,
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
    expect(json(calls[1])).toEqual({
      post_info: {
        privacy_level: 'MUTUAL_FOLLOW_FRIENDS',
        title: 'Behind the scenes',
        disable_comment: false,
        disable_duet: false,
        disable_stitch: true,
        brand_organic_toggle: false,
        brand_content_toggle: false,
        is_aigc: false,
      },
      source_info: { source: 'FILE_UPLOAD', video_size: 10, chunk_size: 10, total_chunk_count: 1 },
    });
    expect(calls[2]).toMatchObject({
      method: 'PUT',
      url: UPLOAD_URL,
      headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-9/10' },
    });
    expect(calls[2]?.headers.Authorization).toBeUndefined();
    expect(checkpoints).toEqual([{ publishId: PUBLISH_ID }, sent]);
    expect(events.slice(0, 3)).toEqual([
      `request:POST ${CREATOR_URL}`,
      'step:init',
      `request:POST ${INIT_URL}`,
    ]);
    assertPublicSendOrder(events, tiktokManifest);
  });

  it('sends chunks in order, the last one carrying the trailing bytes', async () => {
    const size = 2 * CHUNK_BYTES + 5;
    const { result, calls } = await publish(
      [creatorInfo(), initialized(), chunk(206), chunk(201)],
      {
        size,
      },
    );
    expect(result).toMatchObject({ kind: 'pending' });
    expect(json(calls[1])).toMatchObject({
      source_info: { video_size: size, chunk_size: CHUNK_BYTES, total_chunk_count: 2 },
    });
    expect(calls[2]?.headers['Content-Range']).toBe(`bytes 0-${CHUNK_BYTES - 1}/${size}`);
    expect(calls[3]?.headers['Content-Range']).toBe(`bytes ${CHUNK_BYTES}-${size - 1}/${size}`);
    expect(calls[3]?.body).toHaveLength(CHUNK_BYTES + 5);
  });

  it('fails permanently, before any init, when the consented privacy is no longer offered', async () => {
    const { error, calls } = await publish(
      [creatorInfo({ privacy_level_options: ['FOLLOWER_OF_CREATOR', 'SELF_ONLY'] })],
      { consent: { ...CONSENT, privacyLevel: 'PUBLIC_TO_EVERYONE' } },
    );
    expect(error).toEqual({ kind: 'permanent', code: 'privacy_level_option_mismatch' });
    expect(calls).toHaveLength(1);
  });

  it('sends an interaction the creator has since disabled as disabled', async () => {
    const consent = { ...CONSENT, allowComment: true, allowDuet: true, allowStitch: true };
    const { calls } = await publish(
      [creatorInfo({ comment_disabled: true, duet_disabled: true }), initialized(), chunk(201)],
      { consent },
    );
    expect(json(calls[1])).toMatchObject({
      post_info: { disable_comment: true, disable_duet: true, disable_stitch: false },
    });
  });

  it('carries disclosure, the AI label and the cover frame', async () => {
    const consent = { ...CONSENT, disclosure: { yourBrand: true, brandedContent: true } };
    const { calls } = await publish([creatorInfo(), initialized(), chunk(201)], {
      consent,
      settings: { coverTimestampMs: 1_500 },
      ref: { aiGenerated: true },
    });
    expect(json(calls[1])).toMatchObject({
      post_info: {
        brand_organic_toggle: true,
        brand_content_toggle: true,
        is_aigc: true,
        video_cover_timestamp_ms: 1_500,
      },
    });
  });

  it('fails permanently when the video is longer than the creator may post', async () => {
    const { error, calls } = await publish([creatorInfo({ max_video_post_duration_sec: 29 })]);
    expect(error).toEqual({ kind: 'permanent', code: 'duration_too_long' });
    expect(calls).toHaveLength(1);
  });

  it.each([undefined, { privacyLevel: 'SELF_ONLY' }])(
    'refuses to send without a full consent (%j)',
    async (consent) => {
      const { error, calls } = await publish([], { consent });
      expect(error).toEqual({ kind: 'permanent', code: 'consent_missing' });
      expect(calls).toHaveLength(0);
    },
  );

  it('waits a day when the creator hit the daily post cap at init', async () => {
    const { error, checkpoints } = await publish([
      creatorInfo(),
      tiktokError(403, 'spam_risk_too_many_posts', INIT_URL),
    ]);
    expect(error).toEqual({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: TEST_NOW.add({ hours: 24 }),
    });
    expect(checkpoints).toEqual([]);
  });

  it('refuses an upload URL off the declared upload host', async () => {
    const { error } = await publish([
      creatorInfo(),
      initialized('https://evil.example/video/?upload_id=1'),
    ]);
    expect(error).toEqual({ kind: 'permanent', code: 'upload_url_invalid' });
  });

  it.each([
    ['a 5xx on the last chunk', [chunk(503)], 'upload_http_503'],
    ['a 206 on the last chunk', [chunk(206)], 'upload_http_206'],
    ['an expired upload URL', [chunk(403)], 'upload_http_403'],
  ] as const)('treats %s as ambiguous', async (_, upload, detail) => {
    const { error, checkpoints } = await publish([creatorInfo(), initialized(), ...upload]);
    expect(error).toEqual({ kind: 'ambiguous', detail });
    expect(checkpoints).toEqual([{ publishId: PUBLISH_ID }, sent]);
  });

  it('treats a network error during the upload as ambiguous', async () => {
    const { error } = await publish([
      creatorInfo(),
      initialized(),
      { method: 'PUT', url: UPLOAD_URL, error: egressError('timeout') },
    ]);
    expect(error).toEqual({ kind: 'ambiguous', detail: 'timeout' });
  });

  it('sends afresh on a new attempt after a public send that verify found absent', async () => {
    const { result, checkpoints } = await publish([creatorInfo(), initialized(), chunk(201)], {
      state: sent,
    });
    expect(result).toMatchObject({ kind: 'pending' });
    expect(checkpoints).toEqual([{ publishId: PUBLISH_ID }, sent]);
  });
});
