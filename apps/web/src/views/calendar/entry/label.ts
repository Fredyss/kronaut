import { providerUi } from '../../../base/providers/ui.ts';
import { m as calendarText } from '../../../i18n/calendar.ts';
import type { Entry, EntryDestination } from './entries.ts';
import type { Channels, DestinationState } from './state.ts';

export function channelName(destination: EntryDestination, channels: Channels): string {
  return (
    channels.get(destination.accountId)?.displayName ?? providerUi(destination.provider).name()
  );
}

function channelOnNetwork(destination: EntryDestination, channels: Channels): string {
  const network = providerUi(destination.provider).name();
  const channel = channels.get(destination.accountId);
  if (channel === undefined) return network;
  return calendarText.calendar_channel_network({ channel: channel.displayName, network });
}

interface LabelParts {
  readonly entry: Entry;
  readonly states: readonly DestinationState[];
  readonly channels: Channels;
  readonly time: string;
  readonly text: string;
  readonly locale: string;
}

export function entryLabel({ entry, states, channels, time, text, locale }: LabelParts): string {
  const list = new Intl.ListFormat(locale);
  const named = states.map(({ destination, state }) => ({
    channel: channelOnNetwork(destination, channels),
    state: state.label,
  }));
  const [first] = named;
  const same = named.every(({ state }) => state === first?.state);
  const label =
    first !== undefined && same
      ? calendarText.calendar_chip_label({
          time,
          channel: list.format(named.map(({ channel }) => channel)),
          state: first.state,
          text,
        })
      : calendarText.calendar_chip_label_mixed({
          time,
          channels: list.format(named.map(calendarText.calendar_channel_state)),
          text,
        });
  if (entry.post.tags.length === 0) return label;
  const tags = list.format(entry.post.tags.map((tag) => tag.name));
  return calendarText.calendar_chip_tags({ label, tags });
}
