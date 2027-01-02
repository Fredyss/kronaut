import { analyticsSummary, type Client } from '@kronaut/sdk';
import { cn } from '@kronaut/ui';
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { useDateFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m as text } from '../../i18n/analytics.ts';
import { ANALYTICS_ROLES } from '../../records/analytics/roles.ts';
import { channelsQuery } from '../../records/channels/queries.ts';
import { channelNames } from './channel-names.ts';
import { ChannelTable } from './channel-table.tsx';
import { DayChart } from './day-chart.tsx';
import { dailyCounts, rangeOf, type Summary } from './derive.ts';
import { type FilterPatch, Filters } from './filters.tsx';
import { Kpis } from './kpis.tsx';
import { analyticsSearch, DEFAULT_RANGE, isFiltered } from './search.ts';
import { TopPosts } from './top-posts.tsx';
import { Trend } from './trend.tsx';

const route = getRouteApi('/app/analytics');

interface SummaryQuery {
  readonly from: string;
  readonly to: string;
  readonly brand?: string;
  readonly group?: string;
  readonly channel?: string;
  readonly publishType?: string;
}

interface FilteredSummary {
  readonly summary: Summary;
  readonly filtered: boolean;
}

function summaryQuery(client: Client, workspaceId: string, query: SummaryQuery, filtered: boolean) {
  return queryOptions({
    queryKey: ['analytics-summary', workspaceId, query],
    queryFn: async (): Promise<FilteredSummary> => ({
      summary: (await analyticsSummary({ client, path: { workspaceId }, query })).data,
      filtered,
    }),
  });
}

interface ReportProps extends FilteredSummary {
  readonly workspaceId: string;
}

function Report({ summary, workspaceId, filtered }: ReportProps) {
  const client = useApiClient();
  const channels = useQuery(channelsQuery(client, workspaceId)).data ?? [];
  const known = channelNames(channels);
  const names = new Map(
    summary.channels.map((row) => [
      row.channelId,
      known.get(row.channelId) ?? { name: providerUi(row.provider).name(), network: null },
    ]),
  );
  const table = <ChannelTable channels={summary.channels} names={names} />;
  if (summary.totals.destinations === 0) {
    return (
      <>
        <p className="text-muted-foreground">
          {filtered ? text.stats_empty_filtered() : text.stats_empty()}
        </p>
        {summary.channels.length === 0 ? null : (
          <>
            <Kpis summary={summary} />
            {table}
          </>
        )}
      </>
    );
  }
  return (
    <>
      <Kpis summary={summary} />
      <Trend summary={summary} />
      <DayChart counts={dailyCounts(summary)} />
      {table}
      <TopPosts posts={summary.topPosts} names={names} />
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
    ...(search.channel === undefined ? {} : { channel: search.channel }),
    ...(search.type === undefined ? {} : { publishType: search.type }),
  };
  const allowed = workspace !== undefined && ANALYTICS_ROLES.has(workspace.role);
  const summary = useQuery({
    ...summaryQuery(client, workspace?.id ?? '', query, isFiltered(search)),
    enabled: allowed,
    placeholderData: keepPreviousData,
  });
  const choose = (patch: FilterPatch) =>
    void navigate({ to: '/analytics', search: (prev) => analyticsSearch({ ...prev, ...patch }) });
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl tracking-tight">{m.analytics_title()}</h1>
          <p className="text-muted-foreground text-sm">
            {text.stats_range_note({ from: date(range.from), to: date(range.to) })}
          </p>
        </div>
        {workspace === undefined || !allowed ? null : (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Filters workspaceId={workspace.id} search={search} onChange={choose} />
            <span
              aria-hidden="true"
              className={cn(
                'text-muted-foreground text-sm',
                !summary.isPlaceholderData && 'invisible',
              )}
            >
              {m.loading()}
            </span>
            <span role="status" className="sr-only">
              {summary.isPlaceholderData ? m.loading() : ''}
            </span>
          </div>
        )}
      </header>
      <Body workspace={workspace} allowed={allowed} summary={summary} />
    </section>
  );
}

interface BodyProps {
  readonly workspace: { readonly id: string } | undefined;
  readonly allowed: boolean;
  readonly summary: {
    readonly data: FilteredSummary | undefined;
    readonly isError: boolean;
    readonly isPlaceholderData: boolean;
  };
}

function Body({ workspace, allowed, summary }: BodyProps) {
  if (workspace !== undefined && !allowed) {
    return <p className="text-muted-foreground">{text.stats_no_access()}</p>;
  }
  const failed = summary.isError ? (
    <p role="alert" className="text-destructive">
      {text.stats_load_failed()}
    </p>
  ) : null;
  if (workspace === undefined || summary.data === undefined) {
    return failed ?? <p className="text-muted-foreground">{m.loading()}</p>;
  }
  const stale = summary.isPlaceholderData;
  return (
    <>
      {failed}
      <div
        aria-busy={stale}
        className={cn('flex flex-col gap-6 transition-opacity', stale && 'opacity-50')}
      >
        <Report {...summary.data} workspaceId={workspace.id} />
      </div>
    </>
  );
}
