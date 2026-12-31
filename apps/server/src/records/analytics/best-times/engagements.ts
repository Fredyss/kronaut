import { ENGAGEMENT_METRICS, type PostMetric } from '@kronaut/core';

export type Counts = Readonly<Partial<Record<PostMetric, number>>>;

interface Counted {
  readonly publishType: string;
  readonly counts: Counts;
}

const reports = ({ counts }: Counted) =>
  ENGAGEMENT_METRICS.some((metric) => counts[metric] !== undefined);

// Missing likes are hidden likes, never 0 (Instagram). While most posts of a type show theirs, a post that hides them has no known sum.
function hidesLikes(posts: readonly Counted[]): (post: Counted) => boolean {
  const showing = posts.filter(({ counts }) => counts.likes !== undefined).length;
  return ({ counts }) => showing * 2 > posts.length && counts.likes === undefined;
}

function sumsOf(ofType: readonly Counted[]): (post: Counted) => number | null {
  const reporting = ofType.filter(reports);
  const hidden = hidesLikes(reporting);
  const known = reporting.filter((post) => !hidden(post));
  const shared = ENGAGEMENT_METRICS.filter((metric) =>
    known.every(({ counts }) => counts[metric] !== undefined),
  );
  return (post) => {
    if (hidden(post)) return null;
    const values = shared.flatMap((metric) => post.counts[metric] ?? []);
    return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0);
  };
}

// A channel can start to report more metrics, for example after a reconnect, and a network can leave one out where it is 0. Only the metrics that all posts of a type report are added up, so no post scores higher or drops out for that.
export function engagementsOf(posts: readonly Counted[]): (post: Counted) => number | null {
  const sums = new Map(
    [...Map.groupBy(posts, (post) => post.publishType)].map(([type, ofType]) => [
      type,
      sumsOf(ofType),
    ]),
  );
  return (post) => sums.get(post.publishType)?.(post) ?? null;
}
