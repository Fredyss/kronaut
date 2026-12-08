import { analyticsSummary, type Client } from '@kronaut/sdk';
import { cn, Select } from '@kronaut/ui';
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
import { BrandFilter } from '../../records/brands/brand-filter.tsx';
import { channelsQuery } from '../../records/channels/queries.ts';
import { GroupFilter } from '../../records/groups/group-filter.tsx';
import { ChannelTable } from './channel-table.tsx';
import { DayChart } from './day-chart.tsx';
import { dailyCounts, rangeOf, type Summary } from './derive.ts';
import { Kpis } from './kpis.tsx';
import { type AnalyticsSearch, analyticsSearch, DEFAULT_RANGE, RANGE_DAYS } from './search.ts';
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
  const known = new Map(channels.map((channel) => [channel.id, channel.displayName]));
  const names = new Map(
    summary.channels.map((row) => [
      row.channelId,
      known.get(row.channelId) ?? providerUi(row.provider).name(),
    ]),
  );
  if (summary.totals.destinations === 0 && summary.channels.length === 0) {
    return <p className="text-muted-foreground">{text.stats_empty()}</p>;
  }
  return (
    <>
      <Kpis summary={summary} />
      <DayChart counts={dailyCounts(summary)} />
      <ChannelTable channels={summary.channels} names={names} />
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
  };
  const allowed = workspace !== undefined && ANALYTICS_ROLES.has(workspace.role);
  const summary = useQuery({
    ...summaryQuery(client, workspace?.id ?? '', query),
    enabled: allowed,
    placeholderData: keepPreviousData,
  });
  const choose = (patch: Partial<Record<keyof AnalyticsSearch, string | undefined>>) =>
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
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label={text.stats_range_label()}
              value={String(days)}
              onChange={(event) => choose({ days: event.currentTarget.value })}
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
              onChange={(brand) => choose({ brand })}
            />
            <GroupFilter
              workspaceId={workspace.id}
              group={search.group}
              onChange={(group) => choose({ group })}
            />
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
    readonly data: Summary | undefined;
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
        <Report summary={summary.data} workspaceId={workspace.id} />
      </div>
    </>
  );
}
