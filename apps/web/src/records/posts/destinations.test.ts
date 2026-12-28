import { describe, expect, it } from 'vitest';
import { destinationLabel } from './destinations.ts';
import { editableBy } from './permissions.ts';

const NOW = Date.parse('2026-12-23T10:00:00Z');
const MINUTE = 60_000;

function inMinutes(minutes: number): string {
  return new Date(NOW + minutes * MINUTE).toISOString();
}

describe('a destination that is live with a part to come', () => {
  it('says so instead of naming the wait', () => {
    expect(destinationLabel({ state: 'retry_wait', nextPartAt: inMinutes(5) })).toBe(
      'Live, next part to come',
    );
    expect(destinationLabel({ state: 'retry_wait', nextPartAt: null })).toBe('Waiting to retry');
  });

  it('is not offered for editing when its rest is scheduled', () => {
    const post = (publishedAt: string | null) => ({
      destinations: [{ state: 'scheduled', remoteUrl: null, publishedAt }],
    });
    expect(editableBy('owner', post(inMinutes(-5)))).toBe(false);
    expect(editableBy('owner', post(null))).toBe(true);
  });
});
