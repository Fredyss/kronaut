import { describe, expect, it } from 'vitest';
import { coveredBy } from './covered.ts';

type Destination = Parameters<typeof coveredBy>[0][number];

const at = (standingApprovalId: string | null, accountId: string): Destination => ({
  standingApprovalId,
  accountId,
});

const missing = { accountId: 'acct_m' } as unknown as Destination;

describe('coveredBy', () => {
  it.each<[string, Destination[], { standingApprovalId: string; accountId: string }[]]>([
    ['no destinations', [], []],
    ['every destination null', [at(null, 'acct_a'), at(null, 'acct_b')], []],
    ['a missing field', [missing], []],
    [
      'one per distinct id, first account wins',
      [at(null, 'acct_a'), at('sa_1', 'acct_b'), missing, at('sa_1', 'acct_c')],
      [{ standingApprovalId: 'sa_1', accountId: 'acct_b' }],
    ],
    [
      'order of first appearance',
      [at('sa_2', 'acct_a'), at('sa_1', 'acct_b'), at('sa_2', 'acct_c'), at('sa_3', 'acct_d')],
      [
        { standingApprovalId: 'sa_2', accountId: 'acct_a' },
        { standingApprovalId: 'sa_1', accountId: 'acct_b' },
        { standingApprovalId: 'sa_3', accountId: 'acct_d' },
      ],
    ],
  ])('%s', (_, destinations, expected) => {
    expect(coveredBy(destinations)).toEqual(expected);
  });
});
