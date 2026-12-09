import { describe, expect, it } from 'vitest';
import { screenshotName } from './evidence.ts';
import { confirmInstance, parseState } from './state.ts';

const STATE = { pid: 4242, baseUrl: 'http://localhost:5173', startedAt: '2026-12-09T10:00:00Z' };
const alive = () => true;
const dead = () => false;

describe('parseState', () => {
  it('reads no file as no instance', () => {
    expect(parseState(null, alive)).toEqual({ kind: 'none' });
  });

  it('reads a live pid as running and a dead one as stale', () => {
    expect(parseState(JSON.stringify(STATE), alive)).toEqual({ kind: 'running', state: STATE });
    expect(parseState(JSON.stringify(STATE), dead)).toEqual({ kind: 'stale', state: STATE });
  });

  it('reads bad JSON or a bad shape as broken, never as running', () => {
    expect(parseState('{', alive).kind).toBe('broken');
    expect(parseState(JSON.stringify({ ...STATE, pid: 'x' }), alive).kind).toBe('broken');
    expect(parseState(JSON.stringify({ ...STATE, baseUrl: 'nope' }), alive).kind).toBe('broken');
  });
});

describe('screenshotName', () => {
  it('numbers from 01 and keeps only safe characters', () => {
    expect(screenshotName(0, 'Open the post menu…')).toBe('01-open-the-post-menu.png');
    expect(screenshotName(11, 'Approve')).toBe('12-approve.png');
  });
});

describe('confirmInstance', () => {
  const running = { kind: 'running', state: STATE } as const;

  it('keeps a running instance that answers its health check', async () => {
    expect(await confirmInstance(running, async () => true)).toEqual(running);
  });

  it('reads a live pid that does not answer as stale, so nothing signals it', async () => {
    expect(await confirmInstance(running, async () => false)).toEqual({
      kind: 'stale',
      state: STATE,
    });
  });

  it('never asks about a state that is not running', async () => {
    const none = { kind: 'none' } as const;
    expect(
      await confirmInstance(none, async () => {
        throw new Error('asked');
      }),
    ).toEqual(none);
  });
});
