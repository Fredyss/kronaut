import { type AnalyticsPostMetricsResponse, analyticsPostMetrics, type Client } from '@kronaut/sdk';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useDateFormat, useNumberFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { watchText } from '../../base/locale/minutes.ts';
import { providerUi } from '../../base/providers/ui.ts';
import type { Channel } from '../channels/queries.ts';
import type { Post } from '../posts/queries.ts';

export const ANALYTICS_ID = 'analytics';

type Metrics = AnalyticsPostMetricsResponse['destinations'][number];
type Metric = Metrics['snapshots'][number]['metric'];

const ORDER: readonly Metric[] = [
  'likes',
  'reposts',
  'replies',
  'quotes',
  'comments',
  'shares',
  'reactions',
  'bookmarks',
  'saves',
  'views',
  'reach',
  'link_clicks',
  'watch_ms',
  'avg_watch_ms',
];

const DURATIONS: ReadonlySet<Metric> = new Set(['watch_ms', 'avg_watch_ms']);

interface Scope {
  readonly workspaceId: string;
  readonly postId: string;
}

function metricsQuery(client: Client, path: Scope) {
  return queryOptions({
    queryKey: ['post-metrics', path.workspaceId, path.postId],
    queryFn: async () => (await analyticsPostMetrics({ client, path })).data,
  });
}

function Missing() {
  return (
    <>
      <span aria-hidden="true">{m.analytics_missing()}</span>
      <span className="sr-only">{m.analytics_not_reported()}</span>
    </>
  );
}

interface RowProps {
  readonly row: Metrics;
  readonly channel: Channel | undefined;
  readonly provider: string | undefined;
  readonly format: (iso: string) => string;
}

const DAY_MS = 86_400_000;

function WatchTimeUntil({ row, provider }: Pick<RowProps, 'row' | 'provider'>) {
  const date = useDateFormat();
  const late = provider === undefined ? undefined : providerUi(provider).watchTimeDaysLate;
  const readAt = [row.latest.watch_ms, row.latest.avg_watch_ms].flatMap((latest) =>
    latest === undefined || latest.value === null ? [] : [Date.parse(latest.observedAt)],
  );
  if (late === undefined || readAt.length === 0) return null;
  const until = new Date(Math.max(...readAt) - late * DAY_MS);
  return (
    <span className="text-muted-foreground text-xs">
      {m.analytics_watch_until({ day: date(until.toISOString().slice(0, 10)) })}
    </span>
  );
}

function MetricsRow({ row, channel, provider, format }: RowProps) {
  const number = useNumberFormat();
  const { locale } = useLocale();
  const text = (metric: Metric, value: number) =>
    DURATIONS.has(metric) ? watchText(locale, value) : number(value);
  const entries = ORDER.flatMap((metric) => {
    const latest = row.latest[metric];
    return latest === undefined ? [] : [{ metric, ...latest }];
  });
  const asOf = entries
    .map((entry) => entry.observedAt)
    .sort()
    .at(-1);
  return (
    <li className="flex flex-col gap-1">
      <span className="font-medium">{channel?.displayName ?? row.channelId}</span>
      <dl className="flex flex-wrap gap-x-4 gap-y-1">
        {entries.map((entry) => (
          <div key={entry.metric} className="flex gap-1">
            <dt className="text-muted-foreground">
              {m.analytics_metric({ metric: entry.metric })}
            </dt>
            <dd className="tabular-nums">
              {entry.value === null ? <Missing /> : text(entry.metric, entry.value)}
            </dd>
          </div>
        ))}
      </dl>
      {asOf === undefined ? null : (
        <span className="text-muted-foreground text-xs">
          {m.analytics_as_of({ when: format(asOf) })}
        </span>
      )}
      <WatchTimeUntil row={row} provider={provider} />
    </li>
  );
}

interface SectionProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly channels: ReadonlyMap<string, Channel>;
  readonly format: (iso: string) => string;
  readonly readable: boolean;
}

export function useMetricsRows(workspaceId: string, post: Post, readable: boolean) {
  const client = useApiClient();
  const live = post.destinations.some((destination) => destination.publishedAt !== null);
  const metrics = useQuery({
    ...metricsQuery(client, { workspaceId, postId: post.id }),
    enabled: readable && live,
  });
  return readable && live ? (metrics.data?.destinations ?? []) : [];
}

export function AnalyticsSection({ workspaceId, post, channels, format, readable }: SectionProps) {
  const rows = useMetricsRows(workspaceId, post, readable);
  const shown = rows.length > 0;
  useEffect(() => {
    if (shown && window.location.hash === `#${ANALYTICS_ID}`) {
      document.getElementById(ANALYTICS_ID)?.scrollIntoView();
    }
  }, [shown]);
  if (!shown) return null;
  return (
    <section
      id={ANALYTICS_ID}
      className="flex scroll-mt-4 flex-col gap-3 rounded-xl border bg-card p-4 text-sm"
    >
      <h2 className="font-medium">{m.analytics_title()}</h2>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => (
          <MetricsRow
            key={row.destinationId}
            row={row}
            channel={channels.get(row.channelId)}
            provider={post.destinations.find(({ id }) => id === row.destinationId)?.provider}
            format={format}
          />
        ))}
      </ul>
    </section>
  );
}
