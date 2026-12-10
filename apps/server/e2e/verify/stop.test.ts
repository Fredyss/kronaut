import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { claimLaunch, heldLaunch } from './lock.ts';
import type { SignalOutcome } from './shutdown.ts';
import { authFile, readState, writeState } from './state.ts';
import { forgetFiles, releaseInstance, type StopDeps, stopInstance } from './stop.ts';

const NOW = 1_000_000_000;
const OLD = 2 ** 22 + 13;
const dir = () => mkdtempSync(join(tmpdir(), 'verify-stop-'));

function recorder(term: SignalOutcome, exits: readonly boolean[]) {
  const log: string[] = [];
  const waits = [...exits];
  const deps: StopDeps = {
    signal: (pid, name) => {
      log.push(`${name} ${pid}`);
      return name === 'SIGTERM' ? term : 'sent';
    },
    waitForExit: async (pid) => {
      const exited = waits.shift() ?? false;
      log.push(`wait ${pid} ${exited}`);
      return exited;
    },
    release: (pid) => log.push(`release ${pid}`),
  };
  return { log, deps };
}

describe('stopInstance', () => {
  it('releases only after the instance exited', async () => {
    const { log, deps } = recorder('sent', [true]);
    await stopInstance(7, deps);
    expect(log).toEqual(['SIGTERM 7', 'wait 7 true', 'release 7']);
  });

  it('kills an instance that ignores SIGTERM, then releases', async () => {
    const { log, deps } = recorder('sent', [false, true]);
    await stopInstance(7, deps);
    expect(log).toEqual(['SIGTERM 7', 'wait 7 false', 'SIGKILL 7', 'wait 7 true', 'release 7']);
  });

  it('keeps the files of an instance that survives SIGKILL', async () => {
    const { log, deps } = recorder('sent', [false, false]);
    expect(await stopInstance(7, deps)).toMatch(/survived SIGKILL/);
    expect(log).not.toContain('release 7');
  });

  it('releases a gone instance and changes nothing for one it may not signal', async () => {
    const gone = recorder('gone', []);
    await stopInstance(7, gone.deps);
    expect(gone.log).toEqual(['SIGTERM 7', 'release 7']);
    const notOurs = recorder('not-ours', []);
    await stopInstance(7, notOurs.deps);
    expect(notOurs.log).toEqual(['SIGTERM 7']);
  });
});

describe('releaseInstance', () => {
  it('leaves a launch that started meanwhile with its lock and state', () => {
    const d = dir();
    writeFileSync(authFile(OLD, d), '{}');
    claimLaunch(process.pid, NOW, d);
    writeState({ pid: process.pid, baseUrl: 'http://localhost:1', startedAt: 'x' }, d);
    releaseInstance(OLD, d);
    expect(heldLaunch(d)?.pid).toBe(process.pid);
    expect(readState(d).kind).toBe('running');
    expect(existsSync(authFile(OLD, d))).toBe(false);
  });

  it("releases the stopped launch's own state, session and lock", () => {
    const d = dir();
    claimLaunch(process.pid, NOW, d);
    writeState({ pid: process.pid, baseUrl: 'http://localhost:1', startedAt: 'x' }, d);
    writeFileSync(authFile(process.pid, d), '{}');
    releaseInstance(process.pid, d);
    expect(heldLaunch(d)).toBeNull();
    expect(readState(d).kind).toBe('none');
    expect(existsSync(authFile(process.pid, d))).toBe(false);
  });
});

describe('forgetFiles', () => {
  it('spares a live launch without --forget and releases it with --forget', () => {
    const d = dir();
    claimLaunch(process.pid, NOW, d);
    forgetFiles(false, d);
    expect(heldLaunch(d)?.pid).toBe(process.pid);
    forgetFiles(true, d);
    expect(heldLaunch(d)).toBeNull();
  });
});
