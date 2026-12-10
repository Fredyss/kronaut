import { describe, expect, it } from 'vitest';
import {
  changedFiles,
  type Git,
  headPush,
  judgePush,
  NOTES,
  needsDbTests,
  parseRefs,
  treeIsClean,
} from './push-plan.ts';

const HEAD = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);
const REMOTE = 'c'.repeat(40);
const NONE = '0'.repeat(40);
const STATUS = 'status --porcelain --untracked-files=normal';

function fakeGit(answers: Record<string, string>): Git {
  return (...args) => {
    const out = answers[args.join(' ')];
    return out === undefined ? { ok: false, out: '' } : { ok: true, out };
  };
}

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

  it('asks for the db tests on a SQL file anywhere', () => {
    expect(needsDbTests(['infra/compose/postgres-init/roles.sql'])).toBe(true);
  });

  it('asks for the db tests on any server file, a deleted db test and a test helper included', () => {
    expect(needsDbTests(['apps/server/src/records/posts/list.ts'])).toBe(true);
    expect(needsDbTests(['apps/server/src/gone/list.db.test.ts'])).toBe(true);
    expect(needsDbTests(['apps/server/src/steps/publish/testing/seed.ts'])).toBe(true);
  });

  it('asks for the db tests on any package file', () => {
    expect(needsDbTests(['packages/db/src/sweeps.ts'])).toBe(true);
    expect(needsDbTests(['packages/core/src/time.ts'])).toBe(true);
  });

  it('asks for the db tests on the db test config', () => {
    expect(needsDbTests(['vitest.db.config.ts'])).toBe(true);
  });

  it('asks for the db tests on a dependency version change', () => {
    expect(needsDbTests(['pnpm-workspace.yaml'])).toBe(true);
    expect(needsDbTests(['pnpm-lock.yaml'])).toBe(true);
  });

  it('asks for no db tests on web, docs, tools or root files', () => {
    expect(
      needsDbTests([
        'apps/web/src/composer/save.ts',
        'docs/GOAL.md',
        'tools/git-hooks/push-plan.ts',
        'package.json',
        'CLAUDE.md',
      ]),
    ).toBe(false);
  });

  it('asks for the db tests when the changed files are unknown', () => {
    expect(needsDbTests(null)).toBe(true);
  });
});

describe('the working tree check', () => {
  it('passes a tree with nothing changed or untracked', () => {
    expect(treeIsClean(fakeGit({ [STATUS]: '' }))).toBe(true);
  });

  it('sees an untracked file that a status without the untracked flag would hide', () => {
    const git = fakeGit({ [STATUS]: '?? apps/server/src/new.ts', 'status --porcelain': '' });
    expect(treeIsClean(git)).toBe(false);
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

describe('the verdict on a push', () => {
  const PUSH = `refs/heads/x ${HEAD} refs/heads/x ${REMOTE}\n`;
  const cleanRepo = (changed: string) => ({
    'rev-parse HEAD': HEAD,
    [STATUS]: '',
    [`diff --name-only ${REMOTE} ${HEAD}`]: changed,
  });
  const judge = (git: Record<string, string>, failing: string[] = [], stdin = PUSH) => {
    const ran: string[] = [];
    const verdict = judgePush(stdin, 'origin', {
      git: fakeGit(git),
      passes: (command, args) => {
        const name = `${command} ${args[0]}`;
        ran.push(name);
        return !failing.includes(name);
      },
    });
    return { ...verdict, ran };
  };

  it('refuses when git cannot name the checked-out commit', () => {
    expect(judge({ [STATUS]: '' })).toEqual({ push: false, note: NOTES.noHead, ran: [] });
  });

  it('refuses when git names the checked-out commit as nothing', () => {
    expect(judge({ ...cleanRepo(''), 'rev-parse HEAD': '' })).toEqual({
      push: false,
      note: NOTES.noHead,
      ran: [],
    });
  });

  it('lets a push of another branch through without running anything', () => {
    const stdin = `refs/heads/assets ${OTHER} refs/heads/assets ${NONE}\n`;
    expect(judge(cleanRepo(''), [], stdin)).toEqual({ push: true, note: NOTES.notPushed, ran: [] });
  });

  it('refuses a changed or untracked tree before running the gate', () => {
    const git = { ...cleanRepo(''), [STATUS]: ' M CLAUDE.md' };
    expect(judge(git)).toEqual({ push: false, note: NOTES.dirtyTree, ran: [] });
  });

  it('refuses when the gate fails', () => {
    expect(judge(cleanRepo('docs/a.md'), ['pnpm gate'])).toEqual({
      push: false,
      note: NOTES.gateFailed,
      ran: ['pnpm gate'],
    });
  });

  it('runs only the gate when the push changes nothing the db tests read', () => {
    expect(judge(cleanRepo('docs/a.md'))).toEqual({ push: true, note: null, ran: ['pnpm gate'] });
  });

  it('runs the db tests after the gate when the push changes SQL', () => {
    expect(judge(cleanRepo('m.sql'))).toEqual({
      push: true,
      note: null,
      ran: ['pnpm gate', 'docker info', 'pnpm test:db'],
    });
  });

  it('runs the db tests when the push changes a server file', () => {
    expect(judge(cleanRepo('apps/server/src/records/posts/list.ts')).ran).toEqual([
      'pnpm gate',
      'docker info',
      'pnpm test:db',
    ]);
  });

  it('refuses when the db tests fail', () => {
    expect(judge(cleanRepo('m.sql'), ['pnpm test:db'])).toMatchObject({
      push: false,
      note: NOTES.dbFailed,
    });
  });

  it('says the db tests did not run when Docker is down, and lets the push through', () => {
    expect(judge(cleanRepo('m.sql'), ['docker info'])).toEqual({
      push: true,
      note: NOTES.dbNotRun,
      ran: ['pnpm gate', 'docker info'],
    });
  });
});
