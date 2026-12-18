import { describe, expect, it } from 'vitest';
import type { Git } from '../git-hooks/push-plan.ts';
import { gateProblem, type Marks, markPassed } from './gate-mark.ts';

const HEAD = 'a'.repeat(40);

function fakeGit(status: string): Git {
  return (...args) => {
    if (args[0] === 'status') return { ok: true, out: status };
    if (args[0] === 'rev-parse' && args[1] === '--verify') {
      return args[2] === 'nope^{commit}' ? { ok: false, out: '' } : { ok: true, out: HEAD };
    }
    if (args[0] === 'rev-parse') return { ok: true, out: HEAD };
    return { ok: false, out: '' };
  };
}

function memoryMarks(): Marks & { readonly added: string[] } {
  const added: string[] = [];
  return { added, has: (sha) => added.includes(sha), add: (sha) => added.push(sha) };
}

describe('markPassed', () => {
  it('records the pass for HEAD on a clean tree', () => {
    const marks = memoryMarks();
    markPassed(fakeGit(''), marks);
    expect(marks.added).toEqual([HEAD]);
  });

  it('records nothing while the tree has changes, since the gate read them', () => {
    const marks = memoryMarks();
    expect(markPassed(fakeGit(' M a.ts'), marks)).toMatch(/not recorded/);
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
