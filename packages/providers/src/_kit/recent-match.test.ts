import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { type AbsenceProof, decideRecentMatch, type RecentMatch } from './recent-match.ts';

interface Item {
  readonly id: string;
  readonly text: string;
  readonly minutes?: number;
}

const SENT_AT = Temporal.Instant.from('2026-10-21T12:00:00.500Z');
const WINDOW = Temporal.Duration.from({ hours: 1 });

const item = (id: string, minutes: number | undefined, text = 'Other'): Item =>
  minutes === undefined ? { id, text } : { id, text, minutes };

function decide(
  items: readonly Item[],
  absence: Partial<AbsenceProof> | 'never' = {},
): ReturnType<typeof decideRecentMatch> {
  const rule: RecentMatch<Item> = {
    sentAt: SENT_AT,
    clockSkew: Temporal.Duration.from({ minutes: 2 }),
    createdAt: ({ minutes }) =>
      minutes === undefined ? undefined : SENT_AT.add({ milliseconds: minutes * 60_000 }),
    matches: ({ text }) => text === 'Ours',
    found: ({ id }) => ({ kind: 'found', remoteId: id }),
    absence:
      absence === 'never'
        ? 'never'
        : {
            now: SENT_AT.add(WINDOW),
            absentAfter: WINDOW,
            listingEnded: false,
            newestFirst: true,
            ...absence,
          },
  };
  return decideRecentMatch(items, rule);
}

describe('decideRecentMatch', () => {
  it('finds exactly one match created since the send, less the clock skew', () => {
    expect(decide([item('1', 5), item('2', -1, 'Ours'), item('3', -30)])).toEqual({
      kind: 'found',
      remoteId: '2',
    });
  });

  it('counts the whole second the skewed send falls in', () => {
    expect(decide([item('1', -2.005, 'Ours')])).toEqual({ kind: 'found', remoteId: '1' });
    expect(decide([item('1', -2.1, 'Ours'), item('2', -3)])).toEqual({ kind: 'absent' });
  });

  it('is inconclusive on two matches', () => {
    expect(decide([item('1', 1, 'Ours'), item('2', 2, 'Ours')])).toEqual({ kind: 'inconclusive' });
  });

  it('is inconclusive without a match while the window is open', () => {
    const now = SENT_AT.add({ minutes: 59 });
    expect(decide([item('1', -30)], { now, listingEnded: true })).toEqual({ kind: 'inconclusive' });
  });

  it('is absent without a match once the window passed and the listing reached the send', () => {
    expect(decide([item('1', 5), item('2', -30)])).toEqual({ kind: 'absent' });
    expect(decide([item('1', 5)], { listingEnded: true, newestFirst: false })).toEqual({
      kind: 'absent',
    });
  });

  it('is inconclusive when a full page never reaches back to the send', () => {
    const newer = Array.from({ length: 25 }, (_, n) => item(String(n), n + 1));
    expect(decide(newer)).toEqual({ kind: 'inconclusive' });
  });

  it('takes an older item as proof only from a listing that is newest first', () => {
    expect(decide([item('1', 5), item('2', -30)], { newestFirst: false })).toEqual({
      kind: 'inconclusive',
    });
  });

  it('never answers absent for a network that cannot prove it', () => {
    expect(decide([item('1', -30)], 'never')).toEqual({ kind: 'inconclusive' });
  });

  it('is inconclusive when a matching item has no timestamp', () => {
    expect(decide([item('1', undefined, 'Ours'), item('2', -30)])).toEqual({
      kind: 'inconclusive',
    });
    expect(decide([item('1', undefined, 'Ours'), item('2', 1, 'Ours')])).toEqual({
      kind: 'inconclusive',
    });
  });

  it('ignores an item without a timestamp that does not match', () => {
    expect(decide([item('1', undefined), item('2', 1, 'Ours')])).toEqual({
      kind: 'found',
      remoteId: '2',
    });
    expect(decide([item('1', undefined), item('2', -30)])).toEqual({ kind: 'absent' });
  });
});
