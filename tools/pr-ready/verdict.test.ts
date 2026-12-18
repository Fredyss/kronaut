import { describe, expect, it } from 'vitest';
import { parsePrState } from './parse.ts';
import { type PrState, ROUTINE_MARKER, readinessProblems } from './verdict.ts';

const HEAD = 'b'.repeat(40);
const OLD = 'c'.repeat(40);

const routine = (commit: string, verdict: string) => ({
  commit,
  body: `${ROUTINE_MARKER}\nSummary.\n\n**Verdict:** ${verdict}\n\n**Reviewed:** …`,
});

const READY: PrState = {
  draft: false,
  head: HEAD,
  mergeable: 'MERGEABLE',
  checks: [{ name: 'check', done: true, passed: true }],
  threads: [{ resolved: true, where: 'a.ts:1', title: '[P2] fixed' }],
  reviews: [routine(OLD, 'Needs changes (P2)'), routine(HEAD, 'OK (P3 only)')],
};

describe('readinessProblems', () => {
  it('finds nothing on a reviewed, green, mergeable PR without open threads', () => {
    expect(readinessProblems(READY)).toEqual([]);
  });

  it.each<[string, Partial<PrState>, RegExp]>([
    ['a draft', { draft: true }, /draft/],
    ['a conflict', { mergeable: 'CONFLICTING' }, /Conflicts/],
    ['unknown mergeability', { mergeable: 'UNKNOWN' }, /not worked out/],
    ['no checks yet', { checks: [] }, /no checks/],
    ['a failed check', { checks: [{ name: 'db', done: true, passed: false }] }, /CI failed: db/],
    ['a running check', { checks: [{ name: 'db', done: false, passed: false }] }, /running: db/],
    ['a head the routine has not reviewed', { reviews: [routine(OLD, 'OK')] }, /not reviewed b{8}/],
    [
      'a routine verdict that needs changes at the head',
      { reviews: [routine(HEAD, 'Needs changes (P2)')] },
      /verdict on b{8} is "Needs changes \(P2\)"/,
    ],
    [
      'a routine review at the head without a verdict line',
      { reviews: [{ commit: HEAD, body: `${ROUTINE_MARKER} text` }] },
      /no verdict line/,
    ],
    [
      'an unresolved thread',
      { threads: [{ resolved: false, where: 'b.ts:9', title: '[P2] open' }] },
      /1 unresolved/,
    ],
  ])('blocks on %s', (_name, change, expected) => {
    const problems = readinessProblems({ ...READY, ...change });
    expect(problems.join('\n')).toMatch(expected);
  });

  it('takes the latest routine review at the head', () => {
    const reviews = [routine(HEAD, 'Needs changes (P2)'), routine(HEAD, 'OK')];
    expect(readinessProblems({ ...READY, reviews })).toEqual([]);
  });

  it('ignores reviews without the routine marker', () => {
    const reviews = [{ commit: HEAD, body: '**Verdict:** OK' }];
    expect(readinessProblems({ ...READY, reviews }).join('\n')).toMatch(/not reviewed/);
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
            commits: {
              nodes: [
                {
                  commit: {
                    statusCheckRollup: {
                      contexts: {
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
                { commit: { oid: HEAD }, body: 'x' },
                { commit: null, body: 'y' },
              ],
            },
          },
        },
      },
    });
    expect(state.checks).toEqual([
      { name: 'check', done: true, passed: true },
      { name: 'skip', done: true, passed: true },
      { name: 'db', done: false, passed: false },
      { name: 'ext', done: true, passed: false },
    ]);
    expect(state.threads).toEqual([
      { resolved: false, where: 'a.ts:3', title: '[P2] Title here — `a.ts:3`' },
    ]);
    expect(state.reviews.map((review) => review.commit)).toEqual([HEAD, null]);
  });
});
