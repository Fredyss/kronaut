import { describe, expect, it } from 'vitest';
import { advice, classify, cleanupAction, type Status } from './status.ts';

const STATE = { pid: 4242, baseUrl: 'http://localhost:5173', startedAt: '2026-12-09T10:00:00Z' };
const running = { kind: 'running', state: STATE } as const;
const answers = async () => true;
const silent = async () => false;

describe('classify', () => {
  it('keeps a running instance that answers its health check', async () => {
    expect(await classify(running, null, answers)).toEqual(running);
  });

  it('reads a live pid that does not answer as unanswered, not as stale', async () => {
    expect(await classify(running, null, silent)).toEqual({ kind: 'unanswered', state: STATE });
  });

  it('reads no state with a held launch lock as starting', async () => {
    expect(await classify({ kind: 'none' }, 77, answers)).toEqual({ kind: 'starting', pid: 77 });
  });

  it('never asks about a state that is not running', async () => {
    const stale = { kind: 'stale', state: STATE } as const;
    const ask = async () => {
      throw new Error('asked');
    };
    expect(await classify(stale, null, ask)).toEqual(stale);
    expect(await classify({ kind: 'none' }, null, ask)).toEqual({ kind: 'none' });
  });
});

const statuses: readonly Status[] = [
  { kind: 'none' },
  { kind: 'broken', reason: 'state.json is not JSON' },
  { kind: 'stale', state: STATE },
  { kind: 'starting', pid: 77 },
  { kind: 'unanswered', state: STATE },
  running,
];

describe('cleanupAction', () => {
  it('stops only a running instance and leaves a starting or unanswered one alone', () => {
    expect(statuses.map((status) => [status.kind, cleanupAction(status, false)])).toEqual([
      ['none', 'clear'],
      ['broken', 'clear'],
      ['stale', 'clear'],
      ['starting', 'leave'],
      ['unanswered', 'leave'],
      ['running', 'stop'],
    ]);
  });

  it('forgets without signalling anything', () => {
    expect(statuses.map((status) => cleanupAction(status, true))).toEqual(
      statuses.map(() => 'clear'),
    );
  });
});

describe('advice', () => {
  it('never sends a starting or unanswered instance to verify:launch', () => {
    expect(advice({ kind: 'starting', pid: 77 })).not.toContain('verify:launch');
    expect(advice({ kind: 'unanswered', state: STATE })).toContain('--forget');
    expect(advice({ kind: 'unanswered', state: STATE })).not.toContain('verify:launch');
  });
});
