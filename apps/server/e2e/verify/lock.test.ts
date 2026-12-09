import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { claimLaunch, lockHeld, releaseLaunch } from './lock.ts';

const NOW = 1_000_000_000;
const lock = (pid: number, at: number) => JSON.stringify({ pid, at });
const alive = () => true;

describe('lockHeld', () => {
  it('holds the lock of a live launch however long its boot takes', () => {
    expect(lockHeld(lock(7, NOW - 60 * 60_000), alive)).toEqual({ pid: 7, at: NOW - 60 * 60_000 });
  });

  it('frees a lock whose launch is gone', () => {
    expect(lockHeld(lock(7, NOW), () => false)).toBeNull();
  });

  it('frees a missing or unreadable lock', () => {
    expect(lockHeld(null, alive)).toBeNull();
    expect(lockHeld('{', alive)).toBeNull();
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

  it('never names itself as the holder when it loses the create', () => {
    const lockFile = file();
    mkdirSync(lockFile);
    const claim = claimLaunch(process.pid, NOW, lockFile);
    expect(claim).toEqual({ claimed: false, by: 'another launch' });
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
