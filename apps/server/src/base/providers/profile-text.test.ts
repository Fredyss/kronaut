import { describe, expect, it } from 'vitest';
import { profileText } from './profile-text.ts';

describe('the profile text of a channel', () => {
  it('normalizes to NFC and cuts at 500 characters without half a character', () => {
    expect(profileText('Cafe\u0301')).toBe('Caf\u00e9');
    expect(profileText('x'.repeat(600))).toHaveLength(500);
    expect(profileText(`${'x'.repeat(499)}\u{1F600}`)).toBe(`${'x'.repeat(499)}\uFFFD`);
  });

  it('reads a long run of combining marks in linear time', () => {
    const started = performance.now();
    profileText(`a${'\u0301\u0316'.repeat(64 * 1024)}`);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
