import { Temporal } from 'temporal-polyfill';
import { describe, expect, it, vi } from 'vitest';
import type { Channel } from '../../../records/channels/queries.ts';
import type { ApiKey } from '../queries.ts';
import { type GrantProblem, grantProblem, keyChannels, windowEndOf } from './grant-form.ts';

vi.mock('../../../base/locale/browser.ts', () => ({ browserTimeZone: () => 'Europe/Bratislava' }));

const TODAY = '2026-03-10';
const LAST_DAY = '2026-06-07';

describe('grantProblem', () => {
  it.each<[string, string, string, GrantProblem | null]>([
    ['', '', 'x', 'channel'],
    ['acct_1', '', 'x', 'date_past'],
    ['acct_1', 'tomorrow', '3', 'date_past'],
    ['acct_1', '2026-13-01', '3', 'date_past'],
    ['acct_1', '2026-03-09', 'x', 'date_past'],
    ['acct_1', '2026-06-08', 'x', 'date_far'],
    ['acct_1', '2027-01-01', '3', 'date_far'],
    ['acct_1', TODAY, '3', null],
    ['acct_1', LAST_DAY, '3', null],
    ['acct_1', TODAY, '1', null],
    ['acct_1', TODAY, '20', null],
    ['acct_1', TODAY, ' 7 ', null],
    ['acct_1', TODAY, '05', null],
    ['acct_1', TODAY, '', 'cap'],
    ['acct_1', TODAY, '   ', 'cap'],
    ['acct_1', TODAY, '0', 'cap'],
    ['acct_1', TODAY, '21', 'cap'],
    ['acct_1', TODAY, '005', 'cap'],
    ['acct_1', TODAY, '-1', 'cap'],
    ['acct_1', TODAY, '2.5', 'cap'],
    ['acct_1', TODAY, '1e1', 'cap'],
    ['acct_1', TODAY, 'three', 'cap'],
  ])('channel %j, end %j, cap %j -> %s', (channelId, endDate, dailyCap, expected) => {
    expect(grantProblem({ channelId, endDate, dailyCap, today: TODAY })).toBe(expected);
  });
});

function channel(id: string, brandId: string | null): Channel {
  return { id, brandId, displayName: id } as unknown as Channel;
}

function key(resourceScope: string, access: ApiKey['access']): ApiKey {
  return { id: 'grt_1', resourceScope, access } as unknown as ApiKey;
}

const CHANNELS = [
  channel('acct_a', 'brand_1'),
  channel('acct_b', 'brand_2'),
  channel('acct_c', null),
  channel('acct_d', 'brand_1'),
];

const ids = (list: readonly Channel[]) => list.map((item) => item.id);

describe('keyChannels', () => {
  it.each<[string, string, ApiKey['access'], string[]]>([
    ['workspace key', 'workspace', null, ['acct_a', 'acct_b', 'acct_c', 'acct_d']],
    [
      'workspace key ignores a stale access',
      'workspace',
      { brandIds: [], locationIds: [], accountIds: [] },
      ['acct_a', 'acct_b', 'acct_c', 'acct_d'],
    ],
    ['restricted key without access', 'restricted', null, ['acct_a', 'acct_b', 'acct_c', 'acct_d']],
    [
      'brands and accounts',
      'restricted',
      { brandIds: ['brand_1'], locationIds: [], accountIds: ['acct_c', 'acct_gone'] },
      ['acct_a', 'acct_c', 'acct_d'],
    ],
    [
      'accounts only',
      'restricted',
      { brandIds: [], locationIds: [], accountIds: ['acct_b'] },
      ['acct_b'],
    ],
    [
      'reaches nothing',
      'restricted',
      { brandIds: ['brand_9'], locationIds: [], accountIds: [] },
      [],
    ],
  ])('%s', (_name, resourceScope, access, expected) => {
    expect(ids(keyChannels(key(resourceScope, access), CHANNELS))).toEqual(expected);
  });
});

describe('windowEndOf', () => {
  it.each([
    [
      'sends the start of the next local day',
      '2027-09-01T08:00:00Z',
      '2027-09-30',
      '2027-10-01T00:00:00+02:00',
    ],
    [
      'stops at 90 × 24 h from now when a fall-back makes the last day longer',
      '2027-08-31T22:30:00Z',
      '2027-11-29',
      '2027-11-29T23:30:00+01:00',
    ],
  ])('%s', (_name, now, endDate, expected) => {
    expect(windowEndOf(endDate, Temporal.Instant.from(now))).toBe(expected);
  });
});
