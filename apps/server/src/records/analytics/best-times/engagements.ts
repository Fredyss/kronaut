import { ENGAGEMENT_METRICS, type PostMetric } from '@kronaut/core';

export type Counts = Readonly<Partial<Record<PostMetric, number>>>;

interface Counted {
  readonly publishType: string;
  readonly counts: Counts;
}

function sharedMetrics(posts: readonly Counted[]): readonly PostMetric[] {
  const reporting = posts.filter(({ counts }) =>
    ENGAGEMENT_METRICS.some((metric) => counts[metric] !== undefined),
  );
  if (reporting.length === 0) return [];
  return ENGAGEMENT_METRICS.filter((metric) =>
    reporting.every(({ counts }) => counts[metric] !== undefined),
  );
}

// A channel can start to report more metrics, for example after a reconnect, and a network can leave one out where it is 0. Only the metrics that all posts of a type report are added up, so no post scores higher or drops out for that.
export function engagementsOf(posts: readonly Counted[]): (post: Counted) => number | null {
  const shared = new Map(
    [...Map.groupBy(posts, (post) => post.publishType)].map(([type, group]) => [
      type,
      sharedMetrics(group),
    ]),
  );
  return ({ publishType, counts }) => {
    const values = (shared.get(publishType) ?? []).flatMap((metric) => counts[metric] ?? []);
    return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0);
  };
}
