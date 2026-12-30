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

  it('gives posts that did equally well the same sum when newer ones report more metrics', () => {
    expect(sums(of(30, BASIC), of(10, FULL))).toEqual([6]);
  });

  it('takes the new metrics in once nearly all posts report them, and drops the rest', () => {
    expect(sums(of(2, BASIC), of(18, FULL))).toEqual([null, 22]);
    expect(sums(of(3, BASIC), of(17, FULL))).toEqual([6]);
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
