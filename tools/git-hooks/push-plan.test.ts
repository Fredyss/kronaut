import { describe, expect, it } from 'vitest';
import {
  changedFiles,
  type Git,
  headPush,
  needsDbTests,
  parseRefs,
  treeIsClean,
} from './push-plan.ts';

const HEAD = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);
const REMOTE = 'c'.repeat(40);
const NONE = '0'.repeat(40);

describe('the pre-push plan', () => {
  it('reads a pushed branch with the commit the remote has', () => {
    expect(parseRefs(`refs/heads/x ${HEAD} refs/heads/x ${REMOTE}\n`)).toEqual([
      { localSha: HEAD, remoteSha: REMOTE },
    ]);
  });

  it('reads a new branch as having no remote commit', () => {
    expect(parseRefs(`refs/heads/x ${HEAD} refs/heads/x ${NONE}\n`)).toEqual([
      { localSha: HEAD, remoteSha: null },
    ]);
  });

  it('leaves out a deleted branch and blank lines', () => {
    expect(parseRefs(`(delete) ${NONE} refs/heads/x ${REMOTE}\n\n`)).toEqual([]);
  });

  it('finds the push of the checked-out commit among several', () => {
    const refs = parseRefs(
      `refs/heads/assets ${OTHER} refs/heads/assets ${NONE}\nrefs/heads/x ${HEAD} refs/heads/x ${REMOTE}\n`,
    );
    expect(headPush(refs, HEAD)).toEqual({ localSha: HEAD, remoteSha: REMOTE });
  });

  it('finds none when only another branch is pushed', () => {
    expect(
      headPush(parseRefs(`refs/heads/assets ${OTHER} refs/heads/assets ${NONE}\n`), HEAD),
    ).toBe(undefined);
  });

  it('asks for the db tests on a migration or a db test, and on nothing else', () => {
    expect(needsDbTests(['packages/db/migrations/0049_x.sql'])).toBe(true);
    expect(needsDbTests(['apps/server/src/records/posts/list.db.test.ts'])).toBe(true);
    expect(needsDbTests(['apps/server/src/records/posts/list.ts', 'docs/GOAL.md'])).toBe(false);
  });

  it('asks for the db tests when the changed files are unknown', () => {
    expect(needsDbTests(null)).toBe(true);
  });
});

function fakeGit(answers: Record<string, string>): Git {
  return (...args) => {
    const out = answers[args.join(' ')];
    return out === undefined ? { ok: false, out: '' } : { ok: true, out };
  };
}

describe('the working tree check', () => {
  const STATUS = 'status --porcelain --untracked-files=normal';

  it('passes a tree with nothing changed or untracked', () => {
    expect(treeIsClean(fakeGit({ [STATUS]: '' }))).toBe(true);
  });

  it('fails on an untracked file', () => {
    expect(treeIsClean(fakeGit({ [STATUS]: '?? apps/server/src/new.ts' }))).toBe(false);
  });

  it('fails when git status itself fails', () => {
    expect(treeIsClean(fakeGit({}))).toBe(false);
  });
});

describe('the files a push changes', () => {
  it('diffs from the commit the remote has', () => {
    const git = fakeGit({ [`diff --name-only ${REMOTE} ${HEAD}`]: 'a.sql\nb.ts' });
    expect(changedFiles({ localSha: HEAD, remoteSha: REMOTE }, 'origin', git)).toEqual([
      'a.sql',
      'b.ts',
    ]);
  });

  it("diffs a new branch from its merge base with the pushed remote's main", () => {
    const git = fakeGit({
      [`merge-base fork/main ${HEAD}`]: OTHER,
      [`diff --name-only ${OTHER} ${HEAD}`]: 'a.ts',
    });
    expect(changedFiles({ localSha: HEAD, remoteSha: null }, 'fork', git)).toEqual(['a.ts']);
  });

  it('falls back to the merge base when the remote commit is not known locally', () => {
    const git = fakeGit({
      [`merge-base origin/main ${HEAD}`]: OTHER,
      [`diff --name-only ${OTHER} ${HEAD}`]: '',
    });
    expect(changedFiles({ localSha: HEAD, remoteSha: REMOTE }, 'origin', git)).toEqual([]);
  });

  it('reports unknown when there is no merge base to diff from', () => {
    expect(changedFiles({ localSha: HEAD, remoteSha: null }, 'origin', fakeGit({}))).toBe(null);
  });

  it('reports unknown when the merge base answers with nothing', () => {
    const git = fakeGit({ [`merge-base origin/main ${HEAD}`]: '' });
    expect(changedFiles({ localSha: HEAD, remoteSha: null }, 'origin', git)).toBe(null);
  });
});
