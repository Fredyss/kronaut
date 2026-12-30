import { describe, expect, it } from 'vitest';
import { pollDelay } from './poll-delay.ts';

const NOW = Date.parse('2026-12-23T10:00:00Z');
const MINUTE = 60_000;

function inMinutes(minutes: number): string {
  return new Date(NOW + minutes * MINUTE).toISOString();
}

function waiting(minutes: number | null, state = 'retry_wait') {
  return {
    publishSummary: 'in_progress',
    destinations: [
      {
        state,
        scheduledAt: inMinutes(-30),
        nextPartAt: minutes === null ? null : inMinutes(minutes),
        coverResult: null as { readonly state: string } | null,
      },
    ],
  };
}

describe('pollDelay', () => {
  it('sleeps while a part waits, until shortly before it is due', () => {
    expect(pollDelay(waiting(40), NOW)).toBe(30 * MINUTE);
    expect(pollDelay(waiting(1440), NOW)).toBe(60 * MINUTE);
    expect(pollDelay(waiting(5), NOW)).toBe(5000);
  });

  it('looks at the open part, not the planned time, once a person rescheduled the rest', () => {
    expect(pollDelay(waiting(40, 'scheduled'), NOW)).toBe(30 * MINUTE);
  });

  it('looks once a minute while the cover of a live video waits, and stops with it', () => {
    const live = (state: string, minutes: number | null) => {
      const post = waiting(minutes, minutes === null ? 'published' : 'retry_wait');
      const [first] = post.destinations;
      const destinations = first === undefined ? [] : [{ ...first, coverResult: { state } }];
      return { publishSummary: minutes === null ? 'published' : 'in_progress', destinations };
    };
    expect(pollDelay(live('waiting', null), NOW)).toBe(MINUTE);
    expect(pollDelay(live('waiting', 40), NOW)).toBe(MINUTE);
    expect(pollDelay(live('waiting', 5), NOW)).toBe(5000);
    expect(pollDelay(live('not_set', null), NOW)).toBe(false);
  });

  it('keeps asking while a post without a live part retries', () => {
    expect(pollDelay(waiting(null), NOW)).toBe(5000);
  });
});
