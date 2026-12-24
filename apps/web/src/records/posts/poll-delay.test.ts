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

  it('keeps asking while a post without a live part retries', () => {
    expect(pollDelay(waiting(null), NOW)).toBe(5000);
  });
});
