// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { BOUND } from '../queue/testing.tsx';
import { openPage, requestOf, WS, waitingPost } from '../testing.tsx';

afterEach(cleanup);

const NONE = 'Not scheduled';

function mountApproved(version: number) {
  const approval = { requestId: 'req_post_1', state: 'approved', postVersion: 4, resolvedAt: null };
  const request = requestOf('post_1', { ...BOUND, state: 'approved' });
  return openPage('/posts/post_1', () => ({
    [`${WS}/posts`]: { items: [], truncated: false },
    [`${WS}/posts/post_1`]: waitingPost('post_1', 'Main text', {
      version,
      publishSummary: 'draft',
      approval,
    }),
    [`${WS}/posts/post_1/approval-requests`]: { items: [request] },
  }));
}

warmUp(async () => {
  mountApproved(4);
  await screen.findByRole('article', { name: /Ada bluesky/ }, COLD);
});

describe('the time of an approved post', () => {
  it('is the approved one while the post is unchanged', async () => {
    mountApproved(4);
    await screen.findByRole('button', { name: 'Schedule as approved' });
    expect(screen.queryByText(NONE)).toBeNull();
  });

  it('is gone once the post was unscheduled', async () => {
    mountApproved(5);
    await screen.findByRole('button', { name: 'Schedule as approved' });
    expect(screen.getByText(NONE)).toBeDefined();
  });
});
