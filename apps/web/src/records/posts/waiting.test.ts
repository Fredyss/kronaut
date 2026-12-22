import { describe, expect, it } from 'vitest';
import type { PostSummary } from './queries.ts';
import { waitingIn } from './waiting.ts';

function post(id: string, publishSummary: string, scheduleLocal: string | null) {
  return { id, publishSummary, scheduleLocal } as PostSummary;
}

describe('waitingIn', () => {
  it('keeps only posts in review, soonest first and unscheduled ones last', () => {
    const { items, truncated } = waitingIn({
      items: [
        post('none', 'in_review', null),
        post('draft', 'draft', '2026-10-01T10:00:00'),
        post('late', 'in_review', '2026-10-03T10:00:00'),
        post('soon', 'in_review', '2026-10-02T10:00:00'),
      ],
      truncated: true,
    });
    expect(items.map(({ id }) => id)).toEqual(['soon', 'late', 'none']);
    expect(truncated).toBe(true);
  });
});
