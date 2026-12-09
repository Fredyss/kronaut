import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { claimLaunch, lockHeld, releaseLaunch } from './lock.ts';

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

describe('claimLaunch', () => {
  const file = () => join(mkdtempSync(join(tmpdir(), 'verify-lock-')), 'launch.lock');

  it('claims a free lock and refuses a second claim while the holder lives', () => {
    const lockFile = file();
    expect(claimLaunch(process.pid, NOW, lockFile)).toEqual({ claimed: true });
    expect(claimLaunch(424242, NOW, lockFile)).toEqual({
      claimed: false,
      by: `pid ${process.pid}`,
    });
  });

  it('takes over the lock of a gone launch', () => {
    const lockFile = file();
    writeFileSync(lockFile, lock(2 ** 22 + 13, NOW));
    expect(claimLaunch(process.pid, NOW, lockFile)).toEqual({ claimed: true });
    expect(JSON.parse(readFileSync(lockFile, 'utf8')).pid).toBe(process.pid);
  });

  it('releases only its own lock', () => {
    const lockFile = file();
    writeFileSync(lockFile, lock(7, NOW));
    releaseLaunch(8, lockFile);
    expect(existsSync(lockFile)).toBe(true);
    releaseLaunch(7, lockFile);
    expect(existsSync(lockFile)).toBe(false);
  });
});
