import type { MediaRef, PublishItem } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { sendKey } from '../_kit/items.ts';
import {
  assertPublicSendOrder,
  egressError,
  type ScriptedExchange,
  scriptedHttp,
  TEST_NOW,
  testPublishContext,
} from '../_kit/testing.ts';
import { mastodonManifest } from './manifest.ts';
import { mastodonRuntime } from './runtime.ts';
import {
  cat,
  dog,
  failureOf,
  form,
  input,
  main,
  media,
  mediaStatus,
  multipartText,
  ORIGIN,
  PUBLISHED,
  posts,
  SENT_AT,
  STATUS_URL,
  STATUSES,
  TOKEN,
  UPLOAD,
  uploads,
} from './testing.ts';

async function keyOf(sent: ReturnType<typeof input>) {
  const http = scriptedHttp([posts()]);
  await mastodonRuntime.publish(testPublishContext(http).ctx, sent);
  return http.calls[0]?.headers['idempotency-key'];
}

describe('mastodon publish', () => {
  it('uploads with the alt text as description, waits for processing, then posts with media ids', async () => {
    const http = scriptedHttp([uploads('201', 202), uploads('202'), mediaStatus('201', 206)]);
    const first = testPublishContext(http, media);
    const pending = await mastodonRuntime.publish(first.ctx, input([main('Pets', [cat, dog])]));
    http.assertDone();
    expect(pending).toEqual({ kind: 'pending', pollAfterMs: 5_000 });
    const body = multipartText(http.calls[0]);
    expect(http.calls[0]?.headers['content-type']).toMatch(/^multipart\/form-data; boundary=/);
    expect(http.calls[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
    expect(body).toContain('name="description"\r\n\r\nA cat on a mat\r\n');
    expect(body).toContain('name="file"; filename="upload.png"\r\nContent-Type: image/png');
    expect(multipartText(http.calls[1])).not.toContain('name="description"');
    const uploaded = { m1: { id: '201', ready: false }, m2: { id: '202', ready: true } };
    expect(first.checkpoints.at(-1)).toEqual({ media: uploaded });

    const resumed = scriptedHttp([mediaStatus('201', 200), posts()]);
    const second = testPublishContext(resumed, media);
    const sent = input([main('Pets', [cat, dog])], { media: uploaded }, 2);
    const result = await mastodonRuntime.publish(second.ctx, sent);
    resumed.assertDone();
    expect(result).toEqual(PUBLISHED);
    expect(form(resumed.calls[1])).toEqual([
      ['status', 'Pets'],
      ['visibility', 'public'],
      ['media_ids[]', '201'],
      ['media_ids[]', '202'],
    ]);
    expect(resumed.calls[1]?.headers['idempotency-key']).toBe(sendKey(sent));
    assertPublicSendOrder(second.events, mastodonManifest);
    expect(second.events).toEqual([
      'step:upload_media',
      `request:GET ${ORIGIN}/api/v1/media/201`,
      'checkpoint',
      'step:create_status',
      'checkpoint',
      `request:POST ${STATUSES}`,
      'checkpoint',
    ]);
    const ready = { m1: { id: '201', ready: true }, m2: { id: '202', ready: true } };
    expect(second.checkpoints.slice(1)).toEqual([
      { media: ready, sentAt: SENT_AT },
      {
        media: ready,
        sentAt: SENT_AT,
        status: { id: '113000000000000001', url: STATUS_URL },
      },
    ]);
  });

  it('posts a text-only status with its language and no media', async () => {
    const http = scriptedHttp([posts()]);
    const item = { ...main('Ahoj svet https://example.org'), language: 'sk-SK' };
    const result = await mastodonRuntime.publish(testPublishContext(http).ctx, input([item]));
    http.assertDone();
    expect(result).toEqual(PUBLISHED);
    expect(form(http.calls[0])).toEqual([
      ['status', 'Ahoj svet https://example.org'],
      ['visibility', 'public'],
      ['language', 'sk'],
    ]);
  });

  it('never repeats finished uploads or an item already posted', async () => {
    const ready = { m1: { id: '201', ready: true } };
    const http = scriptedHttp([posts()]);
    await mastodonRuntime.publish(
      testPublishContext(http, media).ctx,
      input([main('Cat', [cat])], { media: ready }),
    );
    http.assertDone();

    const none = scriptedHttp([]);
    const posted = { media: ready, sentAt: SENT_AT, status: { id: '113000000000000001' } };
    const result = await mastodonRuntime.publish(
      testPublishContext(none, media).ctx,
      input([main('Cat', [cat])], posted),
    );
    none.assertDone();
    expect(result).toEqual({ kind: 'published', remoteId: '113000000000000001' });
  });

  it('keeps the idempotency key over every attempt to send the same post', async () => {
    const first = await keyOf(input([main('Hi')]));
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await keyOf(input([main('Hi')], {}, 2))).toBe(first);
    expect(await keyOf(input([main('Hi')], {}, 7))).toBe(first);
  });

  it('gives an edited post and another destination a key of their own', async () => {
    const first = await keyOf(input([main('Hi')]));
    expect(await keyOf(input([main('Hi again')]))).not.toBe(first);
    expect(await keyOf({ ...input([main('Hi')]), destinationId: 'dest-2' })).not.toBe(first);
  });

  it('starts no send when the app has no server address', async () => {
    const { ctx, events } = testPublishContext(scriptedHttp([]));
    const post = input([main('Hi')]);
    const { instanceHost: _host, ...app } = post.app;
    expect(await failureOf(mastodonRuntime.publish(ctx, { ...post, app }))).toEqual({
      kind: 'app_config',
      code: 'instance_host_missing',
    });
    expect(events).toEqual(['step:upload_media']);
  });

  it('refuses several items, empty posts and video', async () => {
    const reply: PublishItem = { position: 1, role: 'thread', text: 'Reply', media: [] };
    const video = { ...cat, mime: 'video/mp4' };
    for (const [items, code] of [
      [[main('Root'), reply], 'item_multiple'],
      [[main('  ')], 'text_empty'],
      [[main('Clip', [video])], 'media_type_unsupported'],
    ] as const) {
      const http = scriptedHttp([]);
      expect(
        await failureOf(mastodonRuntime.publish(testPublishContext(http).ctx, input(items))),
      ).toEqual({
        kind: 'permanent',
        code,
      });
    }
  });
});

describe('mastodon publish errors', () => {
  async function publishWith(script: ScriptedExchange[], refs: readonly MediaRef[] = []) {
    const http = scriptedHttp(script);
    const error = await failureOf(
      mastodonRuntime.publish(testPublishContext(http, media).ctx, input([main('Hi', refs)])),
    );
    http.assertDone();
    return error;
  }

  it('maps 401 to a revoked token and 422 to a safe permanent code', async () => {
    expect(
      await publishWith([posts({ status: 401, json: { error: 'The access token is invalid' } })]),
    ).toEqual({
      kind: 'auth_revoked',
    });
    expect(
      await publishWith([
        posts({ status: 422, json: { error: 'Validation failed: Text too long' } }),
      ]),
    ).toEqual({ kind: 'permanent', code: 'status_invalid' });
    expect(await publishWith([uploads('201', 422)], [cat])).toEqual({
      kind: 'permanent',
      code: 'media_invalid',
    });
  });

  it('maps 429 to rate_limited at X-RateLimit-Reset, or five minutes without it', async () => {
    const reset = '2026-10-21T12:04:30.000Z';
    expect(
      await publishWith([posts({ status: 429, headers: { 'x-ratelimit-reset': reset } })]),
    ).toMatchObject({ kind: 'rate_limited', scope: 'account' });
    const limited = await publishWith([uploads('201', 429)], [cat]);
    expect(limited.kind === 'rate_limited' && limited.resetAt.toString()).toBe(
      TEST_NOW.add({ minutes: 5 }).toString(),
    );
    const withReset = await publishWith([
      posts({ status: 429, headers: { 'x-ratelimit-reset': reset } }),
    ]);
    expect(withReset.kind === 'rate_limited' && withReset.resetAt.toString()).toBe(
      '2026-10-21T12:04:30Z',
    );
  });

  it('treats 5xx and network errors as transient before the public send and ambiguous after it', async () => {
    expect(await publishWith([uploads('201', 503)], [cat])).toEqual({
      kind: 'transient',
      detail: 'http_503',
    });
    expect(
      await publishWith([{ method: 'POST', url: UPLOAD, error: egressError('timeout') }], [cat]),
    ).toEqual({
      kind: 'transient',
      detail: 'timeout',
    });
    expect(await publishWith([posts({ status: 502 })])).toEqual({
      kind: 'ambiguous',
      detail: 'http_502',
    });
    expect(
      await publishWith([{ method: 'POST', url: STATUSES, error: egressError('timeout') }]),
    ).toEqual({
      kind: 'ambiguous',
      detail: 'timeout',
    });
    expect(await publishWith([posts({ json: { unexpected: true } })])).toMatchObject({
      kind: 'ambiguous',
    });
  });

  it('rejects media the server failed to process', async () => {
    expect(await publishWith([uploads('201', 202), mediaStatus('201', 422)], [cat])).toEqual({
      kind: 'permanent',
      code: 'media_rejected',
    });
  });
});
