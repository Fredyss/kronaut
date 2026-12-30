import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { byDay } from './entries.ts';

type Destination = PostSummary['destinations'][number];

function on(
  accountId: string,
  time: string,
  state: Destination['state'] = 'scheduled',
): Destination {
  return {
    id: `${accountId}@${time}`,
    accountId,
    provider: 'bluesky',
    publishType: 'post',
    state,
    scheduledAt: `2026-10-13T${time}:00.000Z`,
    publishedAt: null,
    remoteUrl: null,
    lastErrorCode: null,
    customized: false,
    standingApprovalId: null,
    nextPartAt: null,
    coverResult: null,
  };
}

function closeOf(...posts: readonly Destination[][]): string[] {
  const items = posts.map(
    (destinations, index) =>
      ({ id: `post_${index}`, approvalRequest: null, destinations }) as unknown as PostSummary,
  );
  const entries = [...byDay(items, 'UTC').values()].flat();
  return entries.flatMap((entry) => entry.close.map((d) => d.id)).sort();
}

describe('posts close together on one channel', () => {
  it('marks both posts under half an hour apart, and neither at half an hour', () => {
    expect(closeOf([on('a', '09:00')], [on('a', '09:29')])).toEqual(['a@09:00', 'a@09:29']);
    expect(closeOf([on('a', '09:00')], [on('a', '09:30')])).toEqual([]);
    expect(closeOf([on('a', '09:00')], [on('a', '09:00')])).toEqual(['a@09:00', 'a@09:00']);
  });

  it('names only the channel both posts share', () => {
    const both = [on('a', '09:00'), on('b', '09:00')];
    expect(closeOf(both, [on('b', '09:10')])).toEqual(['b@09:00', 'b@09:10']);
    expect(closeOf([on('a', '09:00')], [on('b', '09:00')])).toEqual([]);
  });

  it('counts a post that waits for approval at the time it asks for', () => {
    const waiting = {
      id: 'post_waiting',
      approvalRequest: { state: 'open', scheduleLocal: '2026-10-13T09:10:00', scheduleTz: 'UTC' },
      destinations: [{ ...on('a', '09:10', 'draft'), scheduledAt: null }],
    } as unknown as PostSummary;
    const planned = {
      id: 'post_planned',
      approvalRequest: null,
      destinations: [on('a', '09:00')],
    } as unknown as PostSummary;
    const entries = [...byDay([waiting, planned], 'UTC').values()].flat();
    expect(entries.map((entry) => entry.close.length)).toEqual([1, 1]);
  });

  it('looks past a second publish type of the same post', () => {
    const twice = [on('a', '09:00'), on('a', '09:00', 'published')];
    expect(closeOf(twice, [on('a', '09:10')])).toEqual(['a@09:00', 'a@09:10']);
    expect(closeOf([...twice].reverse(), [on('a', '09:10')])).toEqual(['a@09:00', 'a@09:10']);
  });

  it('marks a planned post after a published one, never the published one', () => {
    expect(closeOf([on('a', '09:00', 'published')], [on('a', '09:10')])).toEqual(['a@09:10']);
    const past = [on('a', '09:00', 'published')];
    expect(closeOf(past, [on('a', '09:10', 'published')])).toEqual([]);
  });

  it.each(['failed', 'blocked', 'canceled'] as const)('ignores a %s post', (state) => {
    expect(closeOf([on('a', '09:00', state)], [on('a', '09:10')])).toEqual([]);
  });

  it('counts a canceled post whose main post is live', () => {
    const live = { ...on('a', '09:00', 'canceled'), publishedAt: '2026-10-13T09:00:05.000Z' };
    expect(closeOf([live], [on('a', '09:10')])).toEqual(['a@09:10']);
  });

  it('never marks a live post whose rest is scheduled again', () => {
    const live = { ...on('a', '09:00'), publishedAt: '2026-10-13T09:00:05.000Z' };
    expect(closeOf([live], [on('a', '09:10')])).toEqual(['a@09:10']);
  });
});
