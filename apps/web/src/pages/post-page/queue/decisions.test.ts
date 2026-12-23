import { describe, expect, it } from 'vitest';
import type { Post } from '../../../records/posts/queries.ts';
import type { ApprovalRequest } from '../../../views/approvals/queries.ts';
import { destinationOf, requestOf, waitingPost } from '../testing.tsx';
import { decidedStatus } from './decisions.ts';
import { BOUND } from './testing.tsx';

function statusOf(states: readonly [string, string], approval: string, answered = approval) {
  const post = waitingPost('post_1', 'Doors', {
    publishSummary: 'scheduled',
    approval: { requestId: 'req_post_1', state: approval, postVersion: 4, resolvedAt: null },
    destinations: [
      destinationOf('dest_1', 'bluesky', { state: states[0] }),
      destinationOf('dest_2', 'mastodon', { state: states[1] }),
    ],
  }) as unknown as Post;
  const request = requestOf('post_1', { ...BOUND, state: answered }) as unknown as ApprovalRequest;
  return decidedStatus({ decision: 'approve', request, seriesId: null }, post);
}

describe('the status of an approved post with channels in different states', () => {
  it.each([
    ['its channel is still a draft beside a scheduled one', 'draft', 'approved', 'unscheduled'],
    ['another approval is needed beside a scheduled channel', 'draft', 'open', 'waits'],
    ['its channel is scheduled', 'scheduled', 'approved', 'scheduled'],
    ['its channel already goes out', 'publishing', 'approved', null],
  ])('when %s', (_, state, approval, expected) => {
    expect(statusOf([state, 'scheduled'], approval)).toBe(expected);
  });

  it('when its channel is scheduled beside a draft that it did not cover', () => {
    expect(statusOf(['scheduled', 'draft'], 'approved')).toBe('scheduled');
  });

  it('trusts the answer over a copy from before the decision', () => {
    expect(statusOf(['draft', 'scheduled'], 'open', 'approved')).toBe('unscheduled');
  });
});
