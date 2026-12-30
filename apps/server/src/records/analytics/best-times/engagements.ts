import { ENGAGEMENT_METRICS, type PostMetric } from '@kronaut/core';

export type Counts = Readonly<Partial<Record<PostMetric, number>>>;

interface Counted {
  readonly publishType: string;
  readonly counts: Counts;
}

const MOST = 0.9;

function sharedMetrics(posts: readonly Counted[]): readonly PostMetric[] {
  const reporting = posts.filter(({ counts }) =>
    ENGAGEMENT_METRICS.some((metric) => counts[metric] !== undefined),
  );
  return ENGAGEMENT_METRICS.filter((metric) => {
    const having = reporting.filter(({ counts }) => counts[metric] !== undefined);
    return having.length > 0 && having.length >= MOST * reporting.length;
  });
}

// A channel can start to report more metrics, for example after a reconnect. Only the metrics nearly all its posts of a type report are added up, so newer posts don't score higher just for that.
export function engagementsOf(posts: readonly Counted[]): (post: Counted) => number | null {
  const shared = new Map(
    [...Map.groupBy(posts, (post) => post.publishType)].map(([type, group]) => [
      type,
      sharedMetrics(group),
    ]),
  );
  return ({ publishType, counts }) => {
    const metrics = shared.get(publishType) ?? [];
    const values = metrics.flatMap((metric) => counts[metric] ?? []);
    if (values.length === 0 || values.length < metrics.length) return null;
    return values.reduce((sum, value) => sum + value, 0);
  };
}
