import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parsePrState } from './parse.ts';
import { type PrState, readinessProblems, routineMarker } from './verdict.ts';

const HEAD = 'b'.repeat(40);
const OLD = 'c'.repeat(40);
const OWNER = 'maintainer';

const routine = (commit: string, verdict: string, author = OWNER) => ({
  author,
  commit,
  body: `${routineMarker(commit)}\nSummary.\n\n**Verdict:** ${verdict}`,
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
        reviews: [{ author: OWNER, commit: HEAD, body: `${routineMarker(HEAD)} text` }],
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
            body: `${routineMarker(HEAD)}\nquoted **Verdict:** OK`,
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
    ['as a bullet', `${routineMarker(HEAD)}\n- **Verdict:** OK`],
    [
      'with the owner spelled in another case',
      `${routineMarker(HEAD)}\n**Verdict:** OK`,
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
        body: `${routineMarker(HEAD)}\n**Verdict:**\nOK`,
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
    [
      'an older commit',
      `${routineMarker(OLD)}\n**Verdict:** OK`,
      /read c{8}; wait for its review of b{8}/,
    ],
    ['no commit', '<!-- kronaut-review-routine -->\n**Verdict:** OK', /does not name the commit/],
  ])('does not take an OK filed under the head whose marker names %s', (_, body, expected) => {
    const reviews = [{ author: OWNER, commit: HEAD, body }];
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

const recorded = JSON.parse(
  readFileSync(new URL('./fixtures/routine-reviews.json', import.meta.url), 'utf8'),
) as { readonly reviews: readonly { readonly commit: string; readonly body: string }[] };

describe('the routine reviews as actually posted', () => {
  const asPosted = (commit: string, body: string): PrState => ({
    ...READY,
    head: commit,
    checks: { ...READY.checks, commit },
    reviews: [{ author: OWNER, commit, body }],
  });

  it.each(recorded.reviews)('refuses $commit, whose marker names no commit', ({ commit, body }) => {
    expect(readinessProblems(asPosted(commit, body), OWNER).join('\n')).toMatch(
      /does not name the commit/,
    );
  });

  it.each(recorded.reviews)(
    'reads the verdict of $commit once its marker names it',
    ({ commit, body }) => {
      const marked = body.replace('<!-- kronaut-review-routine -->', routineMarker(commit));
      expect(readinessProblems(asPosted(commit, marked), OWNER).join('\n')).toMatch(
        /verdict on [0-9a-f]{8} is "(Block|Needs changes)/,
      );
    },
  );
});
