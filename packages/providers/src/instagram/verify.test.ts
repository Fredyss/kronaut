import type { MediaRef, ProviderState } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { injections, probeOutcome, settle } from '../_kit/testing/error-kinds.ts';
import {
  type ScriptedExchange,
  scriptedHttp,
  TEST_NOW,
  testPublishContext,
} from '../_kit/testing.ts';
import { instagramRuntime } from './runtime.ts';
import { input, main, PUBLISH, RECENT, SENT_AT, status } from './testing.ts';

const CONTAINER = '17900000000000021';
const clip: MediaRef = {
  id: 'v1',
  sha256: 'b'.repeat(64),
  mime: 'video/mp4',
  bytes: 50_000_000,
  width: 1080,
  height: 1920,
  durationMs: 30_000,
  aiGenerated: false,
};
const media = { v1: { url: 'https://media.example.org/v1?sig=s1', bytes: new Uint8Array([1]) } };
const reel = (state: ProviderState) => input('reel', [main('Skate #cats', [clip])], state);

async function verify(exchanges: readonly ScriptedExchange[], state: ProviderState, ms = 0) {
  const http = scriptedHttp(exchanges);
  const { ctx } = testPublishContext(http, media, TEST_NOW.add({ milliseconds: ms }));
  const outcome = await instagramRuntime.verify?.(ctx, reel(state));
  http.assertDone();
  return outcome;
}

describe('instagram verify after an ambiguous media_publish', () => {
  it('reads a FINISHED container as absent only from 120 s after the send', async () => {
    const finished = [status(CONTAINER, 'FINISHED')];
    const sent = { container: CONTAINER, sentAt: SENT_AT };
    expect(await verify(finished, sent, 119_999)).toEqual({ kind: 'inconclusive' });
    expect(await verify(finished, sent, 120_000)).toEqual({ kind: 'absent' });
    expect(await verify(finished, sent, 120_001)).toEqual({ kind: 'absent' });
  });

  it('keeps a FINISHED container without a send time inconclusive', async () => {
    const finished = [status(CONTAINER, 'FINISHED')];
    expect(await verify(finished, { container: CONTAINER }, 3_600_000)).toEqual({
      kind: 'inconclusive',
    });
  });

  it('recovers instead of sending media_publish again when the retry finds the container PUBLISHED', async () => {
    const ours = {
      id: '18000000000000007',
      timestamp: '2026-10-21T12:00:10+0000',
      media_type: 'VIDEO',
      permalink: 'https://www.instagram.com/reel/DAbc123/',
    };
    const http = scriptedHttp([
      status(CONTAINER, 'PUBLISHED'),
      { url: RECENT, json: { data: [ours] } },
    ]);
    const { ctx, events } = testPublishContext(http, media, TEST_NOW.add({ minutes: 3 }));
    expect(
      await instagramRuntime.publish(ctx, reel({ container: CONTAINER, sentAt: SENT_AT })),
    ).toEqual({ kind: 'published', remoteId: ours.id, url: ours.permalink });
    http.assertDone();
    expect(http.calls.map((call) => call.url)).not.toContain(PUBLISH);
    expect(events).not.toContain('step:publish_container');
  });
});

describe('instagram verify on an egress failure', () => {
  const script = [status(CONTAINER, 'PUBLISHED'), { url: RECENT, json: { data: [] } }];

  it.each(injections(script))('reads %s at request %i as inconclusive', async (_, __, failing) => {
    const sent = { container: CONTAINER, sentAt: SENT_AT };
    expect(probeOutcome(await settle(verify(failing, sent, 180_000)))).toBe('inconclusive');
  });
});
