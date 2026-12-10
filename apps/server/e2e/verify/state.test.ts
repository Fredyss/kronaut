import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { screenshotName } from './evidence.ts';
import { authFile, forgetState, parseState, releaseState, writeState } from './state.ts';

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

describe('releaseState and forgetState', () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'verify-state-'));
  const write = (d: string, pid: number) => {
    writeState({ pid, baseUrl: 'http://localhost:1', startedAt: '2026-12-09T10:00:00Z' }, d);
    writeFileSync(authFile(pid, d), '{}');
  };

  it("leaves another launch's state and session alone", () => {
    const d = dir();
    write(d, 2);
    writeFileSync(authFile(1, d), '{}');
    releaseState(1, d);
    expect(existsSync(join(d, 'state.json'))).toBe(true);
    expect(existsSync(authFile(2, d))).toBe(true);
    expect(existsSync(authFile(1, d))).toBe(false);
  });

  it('removes its own state and session', () => {
    const d = dir();
    write(d, 1);
    releaseState(1, d);
    expect(existsSync(join(d, 'state.json'))).toBe(false);
    expect(existsSync(authFile(1, d))).toBe(false);
  });

  it('forgets the stored launch and its session', () => {
    const d = dir();
    write(d, 3);
    forgetState(d);
    expect(existsSync(join(d, 'state.json'))).toBe(false);
    expect(existsSync(authFile(3, d))).toBe(false);
  });

  it('forgets the session files of launches that are gone, also with no or broken state', () => {
    const d = dir();
    writeFileSync(authFile(5, d), '{}');
    writeFileSync(authFile(6, d), '{}');
    forgetState(d, (pid) => pid === 6);
    expect(existsSync(authFile(5, d))).toBe(false);
    expect(existsSync(authFile(6, d))).toBe(true);
    writeFileSync(join(d, 'state.json'), '{');
    forgetState(d, () => false);
    expect(existsSync(authFile(6, d))).toBe(false);
    expect(existsSync(join(d, 'state.json'))).toBe(false);
  });
});
