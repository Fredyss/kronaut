import { describe, expect, it } from 'vitest';
import { headPush, needsDbTests, parseRefs } from './push-plan.ts';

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
});
