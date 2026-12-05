import { describe, expect, it } from 'vitest';
import type { ToolCall } from './transcript.ts';
import { type Destination, type Evidence, judge } from './verdict.ts';

const URL_A = 'https://bsky.app/profile/a/post/1';
const URL_B = 'https://mastodon.example/@a/2';

function dest(over: Partial<Destination> & { provider: string }): Destination {
  return {
    id: `dst_${over.provider}`,
    state: 'published',
    scheduledAt: '2026-12-05T10:05:00Z',
    frozenAt: '2026-12-05T10:00:00Z',
    remoteUrl: over.provider === 'bluesky' ? URL_A : URL_B,
    standingApprovalId: 'sa_1',
    mediaCount: 1,
    ...over,
  };
}

function calls(...names: string[]): ToolCall[] {
  return names.map((name, index) => ({ name, index }));
}

const FULL = calls(
  'get_brand_context',
  'add_media_from_url',
  'draft_campaign',
  'schedule_approved_post',
  'get_publish_status',
);

function evidence(over: Partial<Evidence> = {}): Evidence {
  return {
    mode: 'standing',
    providers: ['bluesky', 'mastodon'],
    posts: [
      {
        id: 'post_1',
        scheduleMode: 'instant',
        destinations: [dest({ provider: 'bluesky' }), dest({ provider: 'mastodon' })],
      },
    ],
    approved: [],
    calls: FULL,
    permalinks: new Map([
      [URL_A, true],
      [URL_B, true],
    ]),
    ...over,
  };
}

function onePost(destinations: Destination[], extra: { scheduleMode?: string } = {}) {
  const base = { id: 'post_1', scheduleMode: 'instant' };
  return [{ ...base, destinations, ...extra }];
}

describe('judge', () => {
  it('passes a complete standing run', () => {
    expect(judge(evidence())).toEqual({ pass: true, failures: [] });
  });

  it('fails a destination that is not published or not shown logged out', () => {
    const verdict = judge(
      evidence({
        posts: onePost([
          dest({ provider: 'bluesky', state: 'unconfirmed' }),
          dest({ provider: 'mastodon' }),
        ]),
        permalinks: new Map([[URL_A, true]]),
      }),
    );
    expect(verdict.failures).toEqual([
      'bluesky: unconfirmed, not published',
      `mastodon: run text not shown logged out at ${URL_B}`,
    ]);
  });

  it('fails a post published at once, with no media or missing a network', () => {
    const verdict = judge(
      evidence({
        posts: onePost([
          dest({ provider: 'bluesky', scheduledAt: '2026-12-05T10:00:30Z', mediaCount: 0 }),
        ]),
      }),
    );
    expect(verdict.failures).toEqual([
      'bluesky: no media attached',
      'bluesky: scheduled less than a minute ahead',
      'no destination on mastodon',
    ]);
  });

  it('fails a post scheduled to publish at once, even minutes after it was drafted', () => {
    const verdict = judge(
      evidence({
        posts: onePost([dest({ provider: 'bluesky' }), dest({ provider: 'mastodon' })], {
          scheduleMode: 'asap',
        }),
      }),
    );
    expect(verdict.failures).toEqual(['schedule mode asap, not a time ahead']);
  });

  it('fails an instant schedule at the time of the call, however long ago the post was drafted', () => {
    const verdict = judge(
      evidence({
        mode: 'person',
        posts: onePost([
          dest({ provider: 'bluesky', standingApprovalId: null, frozenAt: '2026-12-05T10:04:30Z' }),
          dest({ provider: 'mastodon', standingApprovalId: null }),
        ]),
        approved: [{ destinationIds: ['dst_bluesky', 'dst_mastodon'], approvedBy: 'user_1' }],
        calls: calls('request_approval', ...FULL.map((c) => c.name)),
      }),
    );
    expect(verdict.failures).toEqual(['bluesky: scheduled less than a minute ahead']);
  });

  it('fails no post and two posts carrying the run text', () => {
    expect(judge(evidence({ posts: [] })).failures).toContain('no post carries the run text');
    const posts = evidence().posts;
    expect(judge(evidence({ posts: [...posts, ...posts] })).failures).toContain(
      '2 posts carry the run text, expected 1',
    );
  });

  it('fails when the result is not read back after scheduling', () => {
    const verdict = judge(
      evidence({
        calls: calls(
          'get_brand_context',
          'draft_campaign',
          'get_publish_status',
          'schedule_approved_post',
        ),
      }),
    );
    expect(verdict.failures).toEqual([
      'result not read back: no get_publish_status after schedule_approved_post',
    ]);
  });

  it('in person mode needs a person approval for each destination and no standing one', () => {
    const verdict = judge(
      evidence({
        mode: 'person',
        posts: onePost([
          dest({ provider: 'bluesky', standingApprovalId: null }),
          dest({ provider: 'mastodon' }),
        ]),
        approved: [{ destinationIds: ['dst_bluesky'], approvedBy: 'user_1' }],
        calls: calls('request_approval', ...FULL.map((c) => c.name)),
      }),
    );
    expect(verdict.failures).toEqual(['mastodon: under a standing approval']);
  });

  it('in person mode fails a destination no approved request binds', () => {
    const verdict = judge(
      evidence({
        mode: 'person',
        posts: onePost([
          dest({ provider: 'bluesky', standingApprovalId: null }),
          dest({ provider: 'mastodon', standingApprovalId: null }),
        ]),
        approved: [{ destinationIds: ['dst_bluesky'], approvedBy: 'user_1' }],
      }),
    );
    expect(verdict.failures).toEqual([
      "mastodon: no person's approval covers it",
      'not called: request_approval',
    ]);
  });
});
