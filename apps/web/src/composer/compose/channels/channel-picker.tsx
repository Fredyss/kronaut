import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { Dispatch, SetStateAction } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { isUnauthenticated } from '../../../base/api/errors.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import { type Brand, brandsQuery, groupByBrand } from '../../../records/brands/queries.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { statusLabel } from '../../../records/channels/status-label.ts';
import { type Group, groupsQuery } from '../../../records/groups/queries.ts';
import { choiceFor, type MediaFacts, type PublishChoice } from '../content/choice.ts';
import { ChannelPills, type PillRow } from './channel-pills.tsx';
import { GroupChips } from './group-chips.tsx';
import { groupSources, manualSources, type Sources, toggled } from './group-picks.ts';

function megabytes(bytes: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'megabyte',
    maximumFractionDigits: 1,
  }).format(bytes / 1_000_000);
}

export function channelHint(
  channel: Channel,
  choice: PublishChoice,
  locale: string,
): string | null {
  if (channel.status !== 'active') return statusLabel(channel.status);
  if (choice.kind === 'needs_image') return composeText.compose_channel_needs_image();
  if (choice.kind === 'needs_video') return composeText.compose_channel_needs_video();
  if (choice.kind === 'image_type_unsupported') return composeText.compose_channel_image_type();
  if (choice.kind === 'too_many_images')
    return composeText.compose_channel_too_many_images({ count: choice.max });
  if (choice.kind === 'image_too_large')
    return composeText.compose_channel_image_too_large({ max: megabytes(choice.maxBytes, locale) });
  if (choice.kind === 'images_too_large')
    return composeText.compose_channel_images_too_large({
      max: megabytes(choice.maxBytes, locale),
    });
  if (choice.kind === 'video_unsupported') return composeText.compose_channel_video_unsupported();
  if (choice.kind === 'unsupported') return composeText.compose_channel_unsupported();
  return null;
}

interface PickerProps {
  readonly channels: readonly Channel[];
  readonly brands: readonly Brand[] | undefined;
  readonly groups: readonly Group[] | undefined;
  readonly mediaFor: (channelId: string) => MediaFacts;
  readonly customized: (channelId: string) => boolean;
  readonly selected: ReadonlySet<string>;
  readonly disabled: boolean;
  readonly toggle: (ids: readonly string[], on: boolean) => void;
  readonly addGroup: (group: Group, ids: readonly string[]) => void;
}

function Pills({
  rows,
  picker: { selected, disabled, toggle },
}: {
  readonly rows: readonly PillRow[];
  readonly picker: PickerProps;
}) {
  return <ChannelPills rows={rows} selected={selected} disabled={disabled} toggle={toggle} />;
}

function BrandGroup({
  name,
  rows,
  picker,
}: {
  name: string;
  rows: readonly PillRow[];
  picker: PickerProps;
}) {
  const selectable = rows.filter((row) => row.usable).map((row) => row.channel.id);
  const all = selectable.length > 0 && selectable.every((id) => picker.selected.has(id));
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline gap-3">
        <h3 className="min-w-0 font-medium text-sm">{name}</h3>
        <button
          type="button"
          className="shrink-0 rounded-sm text-muted-foreground text-xs underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:no-underline disabled:opacity-50"
          disabled={picker.disabled || selectable.length === 0}
          aria-label={
            all
              ? composeText.compose_brand_clear_of({ name })
              : composeText.compose_brand_select_all_of({ name })
          }
          onClick={() => picker.toggle(selectable, !all)}
        >
          {all ? composeText.compose_brand_clear() : composeText.compose_brand_select_all()}
        </button>
      </div>
      <Pills rows={rows} picker={picker} />
    </section>
  );
}

function BrandRows({ rows, picker }: { rows: readonly PillRow[]; picker: PickerProps }) {
  const { brands } = picker;
  if (brands === undefined || brands.length === 0) {
    return <Pills rows={rows} picker={picker} />;
  }
  return (
    <div className="flex flex-col gap-5">
      {groupByBrand(rows, brands).map(({ brand, items }) => (
        <BrandGroup
          key={brand?.id ?? ''}
          name={brand === null ? m.brand_none() : brand.name}
          rows={items}
          picker={picker}
        />
      ))}
    </div>
  );
}

function ChannelPicker(picker: PickerProps) {
  const { channels, mediaFor, customized, selected } = picker;
  const { locale } = useLocale();
  if (channels.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {composeText.compose_no_channels()}{' '}
        <Link to="/channels" className="underline underline-offset-4">
          {composeText.compose_connect_channel()}
        </Link>
      </p>
    );
  }
  const rows = channels.map((channel): PillRow => {
    const choice = choiceFor(channel, mediaFor(channel.id));
    const usable = choice.kind === 'ok' || (customized(channel.id) && selected.has(channel.id));
    const hint = channelHint(channel, choice, locale);
    return { channel, brandId: channel.brandId, hint, usable };
  });
  const usable = new Set(rows.filter((row) => row.usable).map((row) => row.channel.id));
  return (
    <div className="flex flex-col gap-4">
      <BrandRows rows={rows} picker={picker} />
      <GroupChips
        groups={picker.groups}
        usable={usable}
        selected={selected}
        disabled={picker.disabled}
        onPick={picker.addGroup}
      />
    </div>
  );
}

interface ChannelsFieldsetProps {
  readonly workspaceId: string;
  readonly channels: readonly Channel[] | undefined;
  readonly error: Error | null;
  readonly mediaFor: (channelId: string) => MediaFacts;
  readonly customized: (channelId: string) => boolean;
  readonly stored: ReadonlySet<string>;
  readonly selected: ReadonlySet<string>;
  readonly setSelected: Dispatch<SetStateAction<ReadonlySet<string>>>;
  readonly sources: Sources;
  readonly setSources: Dispatch<SetStateAction<Sources>>;
  readonly onGroup: (group: Group, ids: readonly string[]) => void;
  readonly onByHand: (ids: readonly string[]) => void;
  readonly pending: boolean;
}

export function ChannelsFieldset({
  workspaceId,
  channels,
  error,
  mediaFor,
  customized,
  stored,
  selected,
  setSelected,
  sources,
  setSources,
  onGroup,
  onByHand,
  pending,
}: ChannelsFieldsetProps) {
  const client = useApiClient();
  const brands = useQuery(brandsQuery(client, workspaceId)).data;
  const groups = useQuery(groupsQuery(client, workspaceId)).data;
  const held = (id: string) => stored.has(id) && selected.has(id);
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="sr-only">{composeText.compose_channels_title()}</legend>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {isUnauthenticated(error) ? m.login_session_expired() : m.error_generic()}
        </p>
      ) : null}
      {channels === undefined ? null : (
        <ChannelPicker
          channels={channels.filter(({ id, status }) => status !== 'disconnected' || held(id))}
          brands={brands}
          groups={groups}
          mediaFor={mediaFor}
          customized={(id) => customized(id) || held(id)}
          selected={selected}
          disabled={pending}
          toggle={(ids, on) => {
            onByHand(ids.filter((id) => selected.has(id) !== on));
            setSources(manualSources(sources, selected, ids, on));
            setSelected(toggled(selected, ids, on));
          }}
          addGroup={(group, ids) => {
            onGroup(group, ids);
            setSources(groupSources(sources, selected, group.id, ids));
            setSelected(toggled(selected, ids, true));
          }}
        />
      )}
    </fieldset>
  );
}
