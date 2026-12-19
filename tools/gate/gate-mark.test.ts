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
  const runs = new Map<string, string | null>();
  return {
    added,
    has: (sha) => added.includes(sha),
    add: (sha) => added.push(sha),
    begin: (run, sha) => runs.set(run, sha),
    begun: (run) => runs.get(run) ?? null,
    end: (run) => runs.delete(run),
  };
}

function run(start: Git, end: Git): { note: string; added: string[] } {
  const marks = memoryMarks();
  gateStarted(start, marks, 'r1');
  const note = markPassed(end, marks, 'r1');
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

  it.each(['r9', '', '../x'])('records nothing for a run id %j that never started', (id) => {
    const marks = memoryMarks();
    expect(markPassed(fakeGit(''), marks, id)).toMatch(/no pass is recorded/);
    expect(marks.added).toEqual([]);
  });

  it('forgets the start, so a second finish records nothing', () => {
    const marks = memoryMarks();
    gateStarted(fakeGit(''), marks, 'r1');
    markPassed(fakeGit(''), marks, 'r1');
    marks.added.length = 0;
    markPassed(fakeGit(''), marks, 'r1');
    expect(marks.added).toEqual([]);
  });

  it('rejects a malformed run id even when a run of that name was started', () => {
    const marks = memoryMarks();
    gateStarted(fakeGit(''), marks, '../x');
    expect(markPassed(fakeGit(''), marks, '../x')).toMatch(/no pass is recorded/);
    expect(marks.added).toEqual([]);
  });

  it('skips the record instead of failing when the git dir cannot be written', () => {
    const broken = (): never => {
      throw new Error('EPERM');
    };
    const marks = { ...memoryMarks(), begin: broken, add: broken };
    expect(gateStarted(fakeGit(''), marks, 'r1')).toBe('');
    const writable = memoryMarks();
    gateStarted(fakeGit(''), writable, 'r1');
    expect(markPassed(fakeGit(''), { ...writable, add: broken }, 'r1')).toMatch(
      /could not be recorded: Error: EPERM/,
    );
  });

  it('does not credit a run with the commit an overlapping run started on', () => {
    const marks = memoryMarks();
    gateStarted(fakeGit(''), marks, 'a');
    gateStarted(fakeGit('', OTHER), marks, 'b');
    expect(markPassed(fakeGit('', OTHER), marks, 'a')).toMatch(/no pass is recorded/);
    expect(marks.added).toEqual([]);
    markPassed(fakeGit('', OTHER), marks, 'b');
    expect(marks.added).toEqual([OTHER]);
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
