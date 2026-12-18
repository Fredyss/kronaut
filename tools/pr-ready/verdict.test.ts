import { describe, expect, it } from 'vitest';
import { parsePrState } from './parse.ts';
import { type PrState, ROUTINE_MARKER, readinessProblems } from './verdict.ts';

const HEAD = 'b'.repeat(40);
const OLD = 'c'.repeat(40);
const OWNER = 'maintainer';

const reviewed = (sha: string) => `**Reviewed:** PR #1 at \`${sha}\` against \`main\`.`;

const routine = (commit: string, verdict: string, author = OWNER) => ({
  author,
  commit,
  body: `${ROUTINE_MARKER}\nSummary.\n\n**Verdict:** ${verdict}\n\n${reviewed(commit)}`,
});

const READY: PrState = {
  draft: false,
  head: HEAD,
  mergeable: 'MERGEABLE',
  mergeState: 'CLEAN',
  checks: {
    commit: HEAD,
    rollup: 'SUCCESS',
    total: 1,
    list: [{ name: 'check', done: true, passed: true }],
  },
  threadTotal: 1,
  threads: [{ resolved: true, where: 'a.ts:1', title: '[P2] fixed' }],
  reviews: [routine(OLD, 'Needs changes (P2)'), routine(HEAD, 'OK (P3 only)')],
};

function listOf(check: { name: string; done: boolean; passed: boolean }) {
  return { ...READY.checks, list: [check] };
}

describe('readinessProblems', () => {
  it('finds nothing on a reviewed, green, mergeable PR without open threads', () => {
    expect(readinessProblems(READY, OWNER)).toEqual([]);
  });

  it.each<[string, Partial<PrState>, RegExp]>([
    ['a draft', { draft: true }, /draft/],
    ['a conflict', { mergeable: 'CONFLICTING' }, /Conflicts/],
    ['unknown mergeability', { mergeable: 'UNKNOWN' }, /not worked out/],
    ['unknown merge state', { mergeState: 'UNKNOWN' }, /not worked out/],
    ['a merge GitHub blocks', { mergeState: 'BLOCKED' }, /required check or rule/],
    ['a branch behind its base', { mergeState: 'BEHIND' }, /behind its base/],
    ['no checks yet', { checks: { ...READY.checks, list: [], total: 0 } }, /no checks/],
    ['checks of another commit', { checks: { ...READY.checks, commit: OLD } }, /not for the head/],
    ['more checks than were read', { checks: { ...READY.checks, total: 101 } }, /101 checks/],
    [
      'a failed check',
      { checks: listOf({ name: 'db', done: true, passed: false }) },
      /CI failed: db/,
    ],
    [
      'a running check',
      { checks: listOf({ name: 'db', done: false, passed: false }) },
      /running: db/,
    ],
    [
      'a rollup that is not green',
      { checks: { ...READY.checks, rollup: 'PENDING' } },
      /as PENDING/,
    ],
    ['a head the routine has not reviewed', { reviews: [routine(OLD, 'OK')] }, /not reviewed b{8}/],
    [
      'a routine verdict that needs changes at the head',
      { reviews: [routine(HEAD, 'Needs changes (P2)')] },
      /verdict on b{8} is "Needs changes \(P2\)"/,
    ],
    [
      'a routine review at the head without a verdict line',
      {
        reviews: [
          { author: OWNER, commit: HEAD, body: `${ROUTINE_MARKER} text\n${reviewed(HEAD)}` },
        ],
      },
      /no verdict line/,
    ],
    [
      'an unresolved thread',
      { threads: [{ resolved: false, where: 'b.ts:9', title: '[P2] open' }] },
      /1 unresolved/,
    ],
    ['more threads than were read', { threadTotal: 101 }, /100 more review thread/],
    [
      'an OK from someone else after the routine asked for changes',
      { reviews: [routine(HEAD, 'Needs changes (P2)'), routine(HEAD, 'OK', 'stranger')] },
      /Needs changes/,
    ],
    [
      'a verdict quoted mid-line',
      {
        reviews: [
          {
            author: OWNER,
            commit: HEAD,
            body: `${ROUTINE_MARKER}\nquoted **Verdict:** OK\n${reviewed(HEAD)}`,
          },
        ],
      },
      /no verdict line/,
    ],
  ])('blocks on %s', (_name, change, expected) => {
    const problems = readinessProblems({ ...READY, ...change }, OWNER);
    expect(problems.join('\n')).toMatch(expected);
  });

  it('takes the latest routine review at the head', () => {
    const reviews = [routine(HEAD, 'Needs changes (P2)'), routine(HEAD, 'OK')];
    expect(readinessProblems({ ...READY, reviews }, OWNER)).toEqual([]);
  });

  it.each([
    ['as a bullet', `${ROUTINE_MARKER}\n- **Verdict:** OK\n- ${reviewed(HEAD)}`],
    [
      'with the owner spelled in another case',
      `${ROUTINE_MARKER}\n**Verdict:** OK\n${reviewed(HEAD)}`,
      'Maintainer',
    ],
  ])('reads the verdict %s', (_, body, author = OWNER) => {
    const reviews = [{ author, commit: HEAD, body }];
    expect(readinessProblems({ ...READY, reviews }, OWNER)).toEqual([]);
  });

  it('does not read a verdict from the next line', () => {
    const reviews = [
      {
        author: OWNER,
        commit: HEAD,
        body: `${ROUTINE_MARKER}\n**Verdict:**\nOK\n${reviewed(HEAD)}`,
      },
    ];
    expect(readinessProblems({ ...READY, reviews }, OWNER).join('\n')).toMatch(/no verdict line/);
  });

  it.each([
    [
      'a draft',
      { draft: true, mergeable: 'UNKNOWN', mergeState: 'UNKNOWN' },
      ['The PR is a draft.'],
    ],
    ['pre-receive hooks', { mergeState: 'HAS_HOOKS' }, []],
  ])('reports only what blocks for %s', (_, change, expected) => {
    expect(readinessProblems({ ...READY, ...change }, OWNER)).toEqual(expected);
  });

  it.each([
    ['an older commit', reviewed(OLD), /read c{8}; wait for its review of b{8}/],
    ['no commit', '**Reviewed:** PR #1, no sha', /read no commit/],
  ])('does not take an OK filed under the head whose body names %s', (_, line, expected) => {
    const reviews = [
      { author: OWNER, commit: HEAD, body: `${ROUTINE_MARKER}\n**Verdict:** OK\n${line}` },
    ];
    expect(readinessProblems({ ...READY, reviews }, OWNER).join('\n')).toMatch(expected);
  });

  it('ignores reviews without the routine marker', () => {
    const reviews = [{ author: OWNER, commit: HEAD, body: '**Verdict:** OK' }];
    expect(readinessProblems({ ...READY, reviews }, OWNER).join('\n')).toMatch(/not reviewed/);
  });
});

describe('parsePrState', () => {
  it('reads check runs, status contexts, threads and reviews', () => {
    const state = parsePrState({
      data: {
        repository: {
          pullRequest: {
            isDraft: false,
            headRefOid: HEAD,
            mergeable: 'MERGEABLE',
            mergeStateStatus: 'BLOCKED',
            commits: {
              nodes: [
                {
                  commit: {
                    oid: HEAD,
                    statusCheckRollup: {
                      state: 'PENDING',
                      contexts: {
                        totalCount: 4,
                        nodes: [
                          {
                            __typename: 'CheckRun',
                            name: 'check',
                            status: 'COMPLETED',
                            conclusion: 'SUCCESS',
                          },
                          {
                            __typename: 'CheckRun',
                            name: 'skip',
                            status: 'COMPLETED',
                            conclusion: 'SKIPPED',
                          },
                          {
                            __typename: 'CheckRun',
                            name: 'db',
                            status: 'QUEUED',
                            conclusion: null,
                          },
                          { __typename: 'StatusContext', context: 'ext', state: 'FAILURE' },
                        ],
                      },
                    },
                  },
                },
              ],
            },
            reviewThreads: {
              totalCount: 1,
              nodes: [
                {
                  isResolved: false,
                  path: 'a.ts',
                  line: 3,
                  comments: { nodes: [{ body: '**[P2] Title here** — `a.ts:3`\n- more' }] },
                },
              ],
            },
            reviews: {
              nodes: [
                { author: { login: OWNER }, commit: { oid: HEAD }, body: 'x' },
                { author: null, commit: null, body: 'y' },
              ],
            },
          },
        },
      },
    });
    expect(state.mergeState).toBe('BLOCKED');
    expect(state.threadTotal).toBe(1);
    expect(state.checks).toMatchObject({ commit: HEAD, rollup: 'PENDING', total: 4 });
    expect(state.checks.list).toEqual([
      { name: 'check', done: true, passed: true },
      { name: 'skip', done: true, passed: true },
      { name: 'db', done: false, passed: false },
      { name: 'ext', done: true, passed: false },
    ]);
    expect(state.threads).toEqual([
      { resolved: false, where: 'a.ts:3', title: '[P2] Title here — `a.ts:3`' },
    ]);
    expect(state.reviews.map((review) => [review.author, review.commit])).toEqual([
      [OWNER, HEAD],
      [null, null],
    ]);
  });

  it('refuses an answer without a pull request', () => {
    expect(() => parsePrState({ data: { repository: { pullRequest: null } } })).toThrow(/no such/);
  });
});
