import { describe, expect, it } from 'vitest';
import { screenshotName } from './evidence.ts';
import { parseState } from './state.ts';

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
