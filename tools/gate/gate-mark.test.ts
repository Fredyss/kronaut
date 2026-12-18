import { describe, expect, it } from 'vitest';
import type { Git } from '../git-hooks/push-plan.ts';
import { gateProblem, gateStarted, type Marks, markPassed } from './gate-mark.ts';

const HEAD = 'a'.repeat(40);
const OTHER = 'd'.repeat(40);

function fakeGit(status: string, head = HEAD): Git {
  return (...args) => {
    if (args[0] === 'status') return { ok: true, out: status };
    if (args[0] === 'rev-parse' && args[1] === '--verify') {
      return args[2] === 'nope^{commit}' ? { ok: false, out: '' } : { ok: true, out: HEAD };
    }
    if (args[0] === 'rev-parse') return { ok: true, out: head };
    return { ok: false, out: '' };
  };
}

function memoryMarks(): Marks & { readonly added: string[] } {
  const added: string[] = [];
  let started: string | null = null;
  return {
    added,
    has: (sha) => added.includes(sha),
    add: (sha) => added.push(sha),
    begin: (sha) => {
      started = sha;
    },
    begun: () => started,
  };
}

function run(start: Git, end: Git): { note: string; added: string[] } {
  const marks = memoryMarks();
  gateStarted(start, marks);
  const note = markPassed(end, marks);
  return { note, added: marks.added };
}

describe('markPassed', () => {
  it('records the pass for HEAD when the tree was clean at start and end', () => {
    expect(run(fakeGit(''), fakeGit('')).added).toEqual([HEAD]);
  });

  it.each([
    ['the tree had changes at the start', fakeGit(' M a.ts'), fakeGit('')],
    ['the tree has changes at the end', fakeGit(''), fakeGit(' M a.ts')],
    ['HEAD moved during the run', fakeGit(''), fakeGit('', OTHER)],
  ])('records nothing when %s', (_, start, end) => {
    const { note, added } = run(start, end);
    expect(note).toMatch(/no pass is recorded/);
    expect(added).toEqual([]);
  });

  it('records nothing for a run that never started', () => {
    const marks = memoryMarks();
    expect(markPassed(fakeGit(''), marks)).toMatch(/no pass is recorded/);
    expect(marks.added).toEqual([]);
  });

  it('forgets the start, so a second finish records nothing', () => {
    const marks = memoryMarks();
    gateStarted(fakeGit(''), marks);
    markPassed(fakeGit(''), marks);
    marks.added.length = 0;
    markPassed(fakeGit(''), marks);
    expect(marks.added).toEqual([]);
  });
});

describe('gateProblem', () => {
  it('accepts a commit the gate passed on', () => {
    const marks = memoryMarks();
    marks.add(HEAD);
    expect(gateProblem('HEAD', fakeGit(''), marks)).toBeNull();
  });

  it('refuses a commit the gate never passed on', () => {
    expect(gateProblem('HEAD', fakeGit(''), memoryMarks())).toMatch(/has not passed on aaaaaaaa/);
  });

  it('refuses a name that is no commit', () => {
    expect(gateProblem('nope', fakeGit(''), memoryMarks())).toMatch(/names no commit/);
  });
});
