import { describe, expect, it } from 'vitest';
import { lockHeld } from './lock.ts';

const NOW = 1_000_000_000;
const lock = (pid: number, at: number) => JSON.stringify({ pid, at });
const alive = () => true;

describe('lockHeld', () => {
  it('holds a fresh lock of a live launch, so a second launch is refused while the first boots', () => {
    expect(lockHeld(lock(7, NOW - 30_000), alive, NOW)).toEqual({ pid: 7, at: NOW - 30_000 });
  });

  it('frees a lock whose launch is gone', () => {
    expect(lockHeld(lock(7, NOW), () => false, NOW)).toBeNull();
  });

  it('frees a lock older than five minutes, since its pid may be reused', () => {
    expect(lockHeld(lock(7, NOW - 5 * 60_000), alive, NOW)).toBeNull();
  });

  it('frees a missing or unreadable lock', () => {
    expect(lockHeld(null, alive, NOW)).toBeNull();
    expect(lockHeld('{', alive, NOW)).toBeNull();
  });
});
