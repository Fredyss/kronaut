import { analyticsSummary, type Client } from '@kronaut/sdk';
import { Select } from '@kronaut/ui';
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { useDateFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as text } from '../../i18n/analytics.ts';
import { BrandFilter } from '../../records/brands/brand-filter.tsx';
import { channelsQuery } from '../../records/channels/queries.ts';
import { GroupFilter } from '../../records/groups/group-filter.tsx';
import { ChannelTable } from './channel-table.tsx';
import { DayChart } from './day-chart.tsx';
import { dailyCounts, rangeOf, type Summary } from './derive.ts';
import { Kpis } from './kpis.tsx';
import { type AnalyticsSearch, DEFAULT_RANGE, RANGE_DAYS, type RangeDays } from './search.ts';
import { TopPosts } from './top-posts.tsx';

const route = getRouteApi('/app/analytics');

interface SummaryQuery {
  readonly from: string;
  readonly to: string;
  readonly brand?: string;
  readonly group?: string;
}

function summaryQuery(client: Client, workspaceId: string, query: SummaryQuery) {
  return queryOptions({
    queryKey: ['analytics-summary', workspaceId, query],
    queryFn: async () => (await analyticsSummary({ client, path: { workspaceId }, query })).data,
  });
}

function Report({
  summary,
  workspaceId,
}: {
  readonly summary: Summary;
  readonly workspaceId: string;
}) {
  const client = useApiClient();
  const channels = useQuery(channelsQuery(client, workspaceId)).data ?? [];
  const names = new Map(channels.map((channel) => [channel.id, channel]));
  const providers = new Map(summary.channels.map((row) => [row.channelId, row.provider]));
  if (summary.totals.destinations === 0 && summary.channels.length === 0) {
    return <p className="text-muted-foreground">{text.stats_empty()}</p>;
  }
  return (
    <>
      <Kpis summary={summary} />
      <DayChart counts={dailyCounts(summary)} />
      <ChannelTable channels={summary.channels} names={names} />
      <TopPosts posts={summary.topPosts} names={names} provider={providers} />
    </>
  );
}

export function AnalyticsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const date = useDateFormat();
  const days = search.days ?? DEFAULT_RANGE;
  const range = rangeOf(days, Temporal.Now.plainDateISO('UTC'));
  const query = {
    ...range,
    ...(search.brand === undefined ? {} : { brand: search.brand }),
    ...(search.group === undefined ? {} : { group: search.group }),
  };
  const summary = useQuery({
    ...summaryQuery(client, workspace?.id ?? '', query),
    enabled: workspace !== undefined,
    placeholderData: keepPreviousData,
  });
  const choose = (key: keyof AnalyticsSearch) => (value: string | RangeDays | undefined) =>
    void navigate({
      to: '/analytics',
      search: (prev) => {
        const { [key]: _, ...rest } = prev as AnalyticsSearch;
        return value === undefined || value === DEFAULT_RANGE ? rest : { ...rest, [key]: value };
      },
    });
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl tracking-tight">{m.analytics_title()}</h1>
          <p className="text-muted-foreground text-sm">
            {text.stats_range_note({ from: date(range.from), to: date(range.to) })}
          </p>
        </div>
        {workspace === undefined ? null : (
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label={text.stats_range_label()}
              value={String(days)}
              onChange={(event) => choose('days')(Number(event.currentTarget.value) as RangeDays)}
            >
              {RANGE_DAYS.map((option) => (
                <option key={option} value={option}>
                  {text.stats_range_days({ count: option })}
                </option>
              ))}
            </Select>
            <BrandFilter
              workspaceId={workspace.id}
              brand={search.brand}
              onChange={choose('brand')}
            />
            <GroupFilter
              workspaceId={workspace.id}
              group={search.group}
              onChange={choose('group')}
            />
          </div>
        )}
      </header>
      {summary.isError ? (
        <p role="alert" className="text-destructive">
          {text.stats_load_failed()}
        </p>
      ) : summary.data === undefined || workspace === undefined ? (
        <p className="text-muted-foreground">{m.loading()}</p>
      ) : (
        <Report summary={summary.data} workspaceId={workspace.id} />
      )}
    </section>
  );
}
