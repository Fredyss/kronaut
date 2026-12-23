import { Select } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { FilterSelect } from '../../base/ui/filter-select.tsx';
import { m as text } from '../../i18n/analytics.ts';
import { BrandFilter } from '../../records/brands/brand-filter.tsx';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import { GroupFilter } from '../../records/groups/group-filter.tsx';
import { type AnalyticsSearch, DEFAULT_RANGE, RANGE_DAYS } from './search.ts';

export type FilterPatch = Partial<Record<keyof AnalyticsSearch, string | undefined>>;

interface FiltersProps {
  readonly workspaceId: string;
  readonly search: AnalyticsSearch;
  onChange(patch: FilterPatch): void;
}

function typeOptions(channels: readonly Channel[]) {
  const ids = new Set(channels.flatMap((channel) => channel.postTypes.map((type) => type.id)));
  return [...ids].map((id) => ({ id, name: text.stats_type({ type: id }) }));
}

function channelOptions(channels: readonly Channel[]) {
  return channels.map((channel) => {
    const { id, displayName, provider, handle } = channel;
    const twin = channels.some(
      (other) =>
        other.id !== id && other.displayName === displayName && other.provider === provider,
    );
    const name = twin && handle !== null ? `${displayName} (${handle})` : displayName;
    return { id, name: `${name} · ${providerUi(provider).name()}` };
  });
}

export function Filters({ workspaceId, search, onChange }: FiltersProps) {
  const channels = useQuery(channelsQuery(useApiClient(), workspaceId)).data ?? [];
  const chosen = channels.filter((channel) => channel.id === search.channel);
  const types = typeOptions(chosen.length === 0 ? channels : chosen);
  return (
    <>
      <Select
        aria-label={text.stats_range_label()}
        value={String(search.days ?? DEFAULT_RANGE)}
        onChange={(event) => onChange({ days: event.currentTarget.value })}
      >
        {RANGE_DAYS.map((option) => (
          <option key={option} value={option}>
            {text.stats_range_days({ count: option })}
          </option>
        ))}
      </Select>
      <BrandFilter
        workspaceId={workspaceId}
        brand={search.brand}
        onChange={(brand) => onChange({ brand })}
      />
      <GroupFilter
        workspaceId={workspaceId}
        group={search.group}
        onChange={(group) => onChange({ group })}
      />
      {channels.length < 2 && search.channel === undefined ? null : (
        <FilterSelect
          label={text.stats_channel_filter()}
          allLabel={text.stats_channel_filter_all()}
          goneLabel={text.stats_channel_filter_gone()}
          options={channelOptions(channels)}
          value={search.channel}
          onChange={(channel) => onChange({ channel })}
        />
      )}
      {types.length < 2 && search.type === undefined ? null : (
        <FilterSelect
          label={text.stats_type_filter()}
          allLabel={text.stats_type_filter_all()}
          goneLabel={text.stats_type({ type: search.type ?? '' })}
          options={types}
          value={search.type}
          onChange={(type) => onChange({ type })}
        />
      )}
    </>
  );
}
