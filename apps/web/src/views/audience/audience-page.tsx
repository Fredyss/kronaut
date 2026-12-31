import { Button, buttonVariants } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m as main } from '../../base/locale/i18n.ts';
import { FilterSelect } from '../../base/ui/filter-select.tsx';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m } from '../../i18n/audience.ts';
import { BrandFilter } from '../../records/brands/brand-filter.tsx';
import { useCheck } from './actions.ts';
import { commentStateLabel } from './comment.tsx';
import { AudienceList } from './list.tsx';
import { type AudienceChannel, summaryQuery } from './queries.ts';
import { rightsOf } from './roles.ts';
import { type AudienceSearch, STATES } from './search.ts';

const route = getRouteApi('/app/comments');

interface ChannelsProps {
  readonly channels: readonly AudienceChannel[];
}

function lastRead(channels: readonly AudienceChannel[]): string | null {
  return channels.reduce<string | null>(
    (last, { lastReadAt }) =>
      lastReadAt !== null && (last === null || lastReadAt > last) ? lastReadAt : last,
    null,
  );
}

function Checked({
  workspaceId,
  channelId,
  channels,
}: ChannelsProps & { readonly workspaceId: string; readonly channelId: string | undefined }) {
  const format = useFormat(null);
  const { check, checking } = useCheck(workspaceId, channelId);
  const last = lastRead(
    channels.filter(({ accountId }) => channelId === undefined || accountId === channelId),
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-muted-foreground text-sm">
        {last === null ? m.audience_never_checked() : m.audience_checked({ when: format(last) })}
      </p>
      <Button type="button" size="sm" variant="outline" disabled={checking} onClick={check}>
        {checking ? m.audience_checking() : m.audience_check()}
      </Button>
    </div>
  );
}

function Reconnect({ channels }: ChannelsProps) {
  const broken = channels.filter(({ reconnect }) => reconnect);
  if (broken.length === 0) return null;
  return (
    <div
      role="note"
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-waiting px-3 py-2 text-sm"
    >
      <ul>
        {broken.map(({ accountId, accountLabel }) => (
          <li key={accountId}>{m.audience_reconnect({ channel: accountLabel })}</li>
        ))}
      </ul>
      <Link to="/channels" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
        {m.audience_to_channels()}
      </Link>
    </div>
  );
}

function NoChannels() {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-24 text-center">
      <h2 className="font-semibold text-[1.375rem] tracking-tight">
        {m.audience_no_channels_title()}
      </h2>
      <p className="text-muted-foreground text-sm">{m.audience_no_channels_body()}</p>
      <Link to="/channels" className={buttonVariants()}>
        {m.audience_to_channels()}
      </Link>
    </div>
  );
}

interface FiltersProps extends ChannelsProps {
  readonly workspaceId: string;
  readonly search: AudienceSearch;
}

function Filters({ workspaceId, search, channels }: FiltersProps) {
  const navigate = route.useNavigate();
  const choose = (key: keyof AudienceSearch) => (value: string | undefined) =>
    void navigate({
      to: '/comments',
      search: (prev) => {
        const { [key]: _, ...rest } = prev as AudienceSearch;
        return value === undefined ? rest : { ...rest, [key]: value };
      },
    });
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <FilterSelect
        label={m.audience_filter_state()}
        allLabel={m.audience_all()}
        goneLabel={m.audience_all()}
        options={STATES.map((id) => ({ id, name: commentStateLabel(id) }))}
        value={search.state}
        onChange={choose('state')}
      />
      {channels.length > 1 || search.channel !== undefined ? (
        <FilterSelect
          label={m.audience_filter_channel()}
          allLabel={m.audience_all_channels()}
          goneLabel={m.audience_channel_gone()}
          options={channels.map(({ accountId, accountLabel }) => ({
            id: accountId,
            name: accountLabel,
          }))}
          value={search.channel}
          onChange={choose('channel')}
        />
      ) : null}
      <BrandFilter workspaceId={workspaceId} brand={search.brand} onChange={choose('brand')} />
    </div>
  );
}

function Audience({ workspace }: { readonly workspace: Me['workspaces'][number] }) {
  const client = useApiClient();
  const search = route.useSearch();
  const { data, isError } = useQuery(summaryQuery(client, workspace.id));
  if (data === undefined) return <LoadState failed={isError} />;
  const { channels } = data;
  if (channels.length === 0) return <NoChannels />;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Filters workspaceId={workspace.id} search={search} channels={channels} />
        <Checked workspaceId={workspace.id} channelId={search.channel} channels={channels} />
      </div>
      <Reconnect channels={channels} />
      <AudienceList workspaceId={workspace.id} filter={search} rights={rightsOf(workspace.role)} />
    </>
  );
}

export function AudiencePage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-5 py-6 lg:px-8 lg:py-8">
      <h1 className="font-semibold text-2xl tracking-tight">{main.nav_audience()}</h1>
      {workspace === undefined ? null : <Audience workspace={workspace} />}
    </section>
  );
}
