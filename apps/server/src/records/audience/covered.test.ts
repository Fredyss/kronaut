import type { AudienceRead, AudienceThread } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { missingFrom, type StoredComment } from './covered.ts';

const at = (minute: number) =>
  Temporal.Instant.from('2026-12-01T10:00:00Z').add({ minutes: minute });

const thread = (id: string, minute: number): AudienceThread => ({
  id,
  own: false,
  text: id,
  writtenAt: at(minute),
  replies: [],
  moreReplies: false,
});

const stored = (id: string, minute: number, parentId: string | null = null): StoredComment => ({
  id,
  parentId,
  writtenAt: new Date(at(minute).epochMilliseconds),
});

const NONE = new Set<string>();

function missing(
  read: AudienceRead,
  comments: readonly StoredComment[],
  { seen = NONE, cut = NONE }: { seen?: ReadonlySet<string>; cut?: ReadonlySet<string> } = {},
) {
  return missingFrom(read, comments, { seen, cut });
}

describe('which stored comments a read shows to be gone', () => {
  it('is all it did not show when it was complete', () => {
    const comments = [stored('a', 5), stored('b', 1), stored('c', 2, 'a')];
    const read = { threads: [thread('a', 5)], more: false };
    expect(missing(read, comments, { seen: new Set(['a']) })).toEqual(['b', 'c']);
  });

  it('leaves out what is as old as the oldest one of a read that was cut off, or older', () => {
    const comments = [stored('newer', 6), stored('same', 5), stored('older', 4)];
    expect(missing({ threads: [thread('x', 5), thread('y', 9)], more: true }, comments)).toEqual([
      'newer',
    ]);
  });

  it('judges a reply by the comment above it', () => {
    const comments = [stored('old', 1), stored('late reply', 9, 'old')];
    expect(missing({ threads: [thread('x', 5)], more: true }, comments)).toEqual([]);
  });

  it('leaves out replies under a comment whose replies did not all come', () => {
    const comments = [stored('a', 5), stored('b', 6, 'a')];
    const read = { threads: [thread('a', 5)], more: false };
    expect(missing(read, comments, { seen: new Set(['a']), cut: new Set(['a']) })).toEqual([]);
  });

  it('is nothing after a read that stopped on the way', () => {
    const read: AudienceRead = { threads: [], more: false, stoppedBy: { kind: 'transient' } };
    expect(missing(read, [stored('a', 5)])).toEqual([]);
  });

  it('is nothing when a cut-off read brought nothing', () => {
    expect(missing({ threads: [], more: true }, [stored('a', 5)])).toEqual([]);
  });
});
