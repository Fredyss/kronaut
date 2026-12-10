import { describe, expect, it } from 'vitest';
import { parseDriveArgs, type RunnableDrive, runDrive } from './run.ts';

type Log = string[];

const step = (name: string, fail = false) => ({
  name,
  run: async (log: Log) => {
    log.push(name);
    if (fail) throw new Error(`${name} broke`);
  },
});

const snap = async (index: number, name: string) => `${index}-${name}.png`;

describe('runDrive', () => {
  it('stops at the first failed step and still shoots it', async () => {
    const log: Log = [];
    const drive: RunnableDrive<Log, null> = { steps: [step('a'), step('b', true), step('c')] };
    const outcome = await runDrive(drive, log, null, snap);
    expect(log).toEqual(['a', 'b']);
    expect(outcome.failure).toEqual({ step: 'b', error: 'b broke' });
    expect(outcome.steps).toEqual([
      { name: 'a', screenshot: '0-a.png' },
      { name: 'b', screenshot: '1-b.png' },
    ]);
  });

  it('runs the teardown after a failed step', async () => {
    const log: Log = [];
    const drive: RunnableDrive<Log, null> = {
      steps: [step('a', true)],
      teardown: async (l) => {
        l.push('teardown');
      },
    };
    const outcome = await runDrive(drive, log, null, snap);
    expect(log).toEqual(['a', 'teardown']);
    expect(outcome.teardownError).toBeNull();
  });

  it('reports a failed teardown without hiding the step failure', async () => {
    const drive: RunnableDrive<Log, null> = {
      steps: [step('a', true)],
      teardown: async () => {
        throw new Error('rule stayed on');
      },
    };
    const outcome = await runDrive(drive, [], null, snap);
    expect(outcome.failure?.step).toBe('a');
    expect(outcome.teardownError).toBe('rule stayed on');
  });

  it('keeps going when a screenshot fails', async () => {
    const drive: RunnableDrive<Log, null> = { steps: [step('a', true)] };
    const outcome = await runDrive(drive, [], null, async () => {
      throw new Error('page closed');
    });
    expect(outcome.steps).toEqual([{ name: 'a', screenshot: null }]);
    expect(outcome.failure?.step).toBe('a');
  });
});

describe('parseDriveArgs', () => {
  const drives = { composer: {} };

  it('takes the feature from any position and spots --headed', () => {
    expect(parseDriveArgs(['--headed', 'composer'], drives)).toEqual({
      feature: 'composer',
      known: true,
      headed: true,
    });
  });

  it('does not take an inherited object key for a feature', () => {
    expect(parseDriveArgs(['toString'], drives).known).toBe(false);
    expect(parseDriveArgs([], drives)).toEqual({ feature: null, known: false, headed: false });
  });
});
