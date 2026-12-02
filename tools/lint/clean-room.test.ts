import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { branchMessages, cleanRoomHits, DENYLIST, trackedTextFiles } from './clean-room.ts';
import { nameHash, tokenHash } from './clean-room-hash.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const listed = JSON.parse(readFileSync(join(ROOT, DENYLIST), 'utf8')) as string[];
const denied = new Set(listed);
const messages = branchMessages(ROOT);

describe('clean-room name gate', () => {
  it('keeps a sorted list of unique SHA-256 hashes and nothing else', () => {
    expect(listed.length).toBeGreaterThanOrEqual(15);
    expect(listed.every((entry) => /^[0-9a-f]{64}$/.test(entry))).toBe(true);
    expect(denied.size).toBe(listed.length);
    expect([...listed].sort()).toEqual(listed);
  });

  it('finds no denied name in the tracked text files', () => {
    const files = trackedTextFiles(ROOT);
    expect(files.size).toBeGreaterThan(1000);
    expect(files.has('CLAUDE.md')).toBe(true);
    expect(files.has('pnpm-lock.yaml')).toBe(false);
    expect(cleanRoomHits(files, denied)).toEqual([]);
  }, 60_000);

  it.skipIf(messages === undefined)('finds no denied name in the branch commit messages', () => {
    expect(cleanRoomHits(messages ?? new Map(), denied)).toEqual([]);
  });
});

describe('the clean-room rules', () => {
  const rules = new Set([nameHash('Alpha Beta'), nameHash('gamma')]);

  it('hashes a name as its lowercase letters and digits, joined', () => {
    expect(nameHash('Alpha Beta')).toBe(tokenHash('alphabeta'));
    expect(nameHash(' alpha-BETA ')).toBe(nameHash('AlphaBeta'));
    expect(nameHash('gamma')).toBe(tokenHash('gamma'));
    expect(() => nameHash('one two three four')).toThrow();
    expect(() => nameHash(' - ')).toThrow();
  });

  it('reports a three-word name, also across lines, but not its parts', () => {
    const three = new Set([nameHash('Red Blue Green')]);
    const sources = new Map([
      ['a.md', 'red blue green'],
      ['b.md', 'ends red\nBlue-Green here'],
      ['c.md', 'red blue, blue green, green red'],
      ['d.md', 'redbluegreen'],
    ]);
    expect(cleanRoomHits(sources, three)).toEqual(['a.md:1', 'b.md:2', 'd.md:1']);
  });

  it('reports the file and line of single words, joined pairs and pairs across lines', () => {
    const sources = new Map([
      ['a.md', 'one\nGAMMA rays\nnothing here'],
      ['b.ts', 'const alphaBeta = 1;\nalpha-beta and Alpha Beta'],
      ['c.md', 'ends with alpha\nbeta starts here'],
      ['d.md', 'gammas, beta alpha, alpha delta beta, alphabetical'],
      ['e.ts', 'const x = "GAMMA";\r\n'],
    ]);
    expect(cleanRoomHits(sources, rules)).toEqual([
      'a.md:2',
      'b.ts:1',
      'b.ts:2',
      'c.md:2',
      'e.ts:1',
    ]);
  });
});
