import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  claimLaunch,
  dropLaunchLock,
  heldLaunch,
  lockHeld,
  releaseLaunch,
  takeOver,
} from './lock.ts';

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
  const dir = () => mkdtempSync(join(tmpdir(), 'verify-lock-'));

  it('claims a free lock and refuses a second claim while the holder lives', () => {
    const d = dir();
    expect(claimLaunch(process.pid, NOW, d)).toEqual({ claimed: true });
    expect(claimLaunch(424242, NOW, d)).toEqual({
      claimed: false,
      by: `pid ${process.pid}`,
    });
  });

  it('takes over the lock of a gone launch', () => {
    const d = dir();
    writeFileSync(join(d, 'launch-1.lock'), lock(2 ** 22 + 13, NOW));
    expect(claimLaunch(process.pid, NOW, d)).toEqual({ claimed: true });
    expect(JSON.parse(readFileSync(join(d, 'launch-2.lock'), 'utf8')).pid).toBe(process.pid);
    expect(existsSync(join(d, 'launch-1.lock'))).toBe(false);
  });

  it('lets only one of two launches take over the same gone lock', () => {
    const d = dir();
    writeFileSync(join(d, 'launch-1.lock'), lock(2 ** 22 + 13, NOW));
    expect(takeOver(process.pid, NOW, d, 1)).toEqual({ claimed: true });
    expect(takeOver(424242, NOW, d, 1)).toEqual({ claimed: false, by: `pid ${process.pid}` });
    expect(heldLaunch(d)?.pid).toBe(process.pid);
  });

  it('never names itself as the holder when it loses the create', () => {
    const d = dir();
    mkdirSync(join(d, 'launch-1.lock'));
    const claim = takeOver(process.pid, NOW, d, 0);
    expect(claim).toEqual({ claimed: false, by: 'another launch' });
  });

  it('reports a failed create as an error, not as a lost race', () => {
    const d = dir();
    mkdirSync(join(d, `launch-1.lock.${process.pid}.tmp`));
    expect(() => takeOver(process.pid, NOW, d, 0)).toThrow(/EISDIR/);
  });

  it('releases only its own lock', () => {
    const d = dir();
    const lockFile = join(d, 'launch-1.lock');
    writeFileSync(lockFile, lock(7, NOW));
    releaseLaunch(8, d);
    expect(existsSync(lockFile)).toBe(true);
    releaseLaunch(7, d);
    expect(heldLaunch(d)).toBeNull();
  });

  it('never hands out a lock number twice, also after a release or a forget', () => {
    const d = dir();
    expect(claimLaunch(process.pid, NOW, d)).toEqual({ claimed: true });
    releaseLaunch(process.pid, d);
    expect(claimLaunch(process.pid, NOW, d)).toEqual({ claimed: true });
    expect(existsSync(join(d, 'launch-2.lock'))).toBe(true);
    dropLaunchLock(d);
    expect(claimLaunch(process.pid, NOW, d)).toEqual({ claimed: true });
    expect(existsSync(join(d, 'launch-3.lock'))).toBe(true);
    expect(takeOver(424242, NOW, d, 1).claimed).toBe(false);
  });

  it('leaves no staging file behind', () => {
    const d = dir();
    claimLaunch(process.pid, NOW, d);
    expect(takeOver(424242, NOW, d, 0).claimed).toBe(false);
    releaseLaunch(process.pid, d);
    expect(readdirSync(d)).toEqual(['launch-1.lock']);
  });

  it("cleanup without --forget never releases a live launch's lock", () => {
    const d = dir();
    writeFileSync(join(d, 'launch-1.lock'), lock(2 ** 22 + 13, NOW));
    expect(claimLaunch(process.pid, NOW, d)).toEqual({ claimed: true });
    dropLaunchLock(d, (pid) => pid === process.pid);
    expect(heldLaunch(d)?.pid).toBe(process.pid);
    dropLaunchLock(d);
    expect(heldLaunch(d)).toBeNull();
  });
});
