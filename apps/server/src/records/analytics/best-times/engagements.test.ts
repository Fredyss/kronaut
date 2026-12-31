import { describe, expect, it } from 'vitest';
import { type Counts, engagementsOf } from './engagements.ts';

const of = (count: number, counts: Counts, publishType = 'post') =>
  Array.from({ length: count }, () => ({ publishType, counts }));

const sums = (...posts: ReturnType<typeof of>[]) => {
  const all = posts.flat();
  return [...new Set(all.map(engagementsOf(all)))];
};

const BASIC = { likes: 5, comments: 1 };
const FULL = { ...BASIC, shares: 7, bookmarks: 9 };

describe('engagementsOf', () => {
  it('adds up all metrics when every post reports them, and leaves out the views', () => {
    expect(sums(of(20, { ...FULL, views: 1000 }))).toEqual([22]);
  });

  it('gives posts that did equally well the same sum when newer ones report more', () => {
    expect(sums(of(30, BASIC), of(10, FULL))).toEqual([6]);
  });

  it('keeps a weak post whose empty shares the network left out', () => {
    const { shares: _, ...unshared } = FULL;
    expect(sums(of(38, FULL), of(1, unshared))).toEqual([15]);
  });

  it('leaves out a post that hides its likes instead of the likes of all', () => {
    expect(sums(of(99, { likes: 200, comments: 3 }), of(1, { comments: 3 }))).toEqual([203, null]);
  });

  it('leaves out the likes once half of the posts hide them', () => {
    expect(sums(of(5, { likes: 200, comments: 3 }), of(5, { comments: 3 }))).toEqual([3]);
  });

  it('is empty when no metric is reported by all', () => {
    expect(sums(of(3, { likes: 1 }), of(3, { comments: 1 }))).toEqual([null]);
  });

  it('looks at each post type apart', () => {
    expect(sums(of(20, FULL), of(5, { shares: 3 }, 'story'))).toEqual([22, 3]);
  });

  it('is empty for a post without any engagement metric, which does not hold back the others', () => {
    expect(sums(of(10, { views: 50 }), of(10, BASIC))).toEqual([null, 6]);
  });

  it('counts a reported 0 as 0', () => {
    expect(sums(of(10, { likes: 0 }))).toEqual([0]);
  });
});
