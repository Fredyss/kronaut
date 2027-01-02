import { m } from '../../../base/locale/i18n.ts';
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
  if (channel === undefined || channel.displayName === network) return network;
  return calendarText.calendar_channel_network({ channel: channel.displayName, network });
}

function namesOf(list: readonly EntryDestination[], channels: Channels, locale: string): string {
  const unique = [...new Map(list.map((d) => [d.accountId, d])).values()];
  return new Intl.ListFormat(locale).format(unique.map((d) => channelOnNetwork(d, channels)));
}

export function customizedNote(entry: Entry, channels: Channels, locale: string): string | null {
  const own = entry.destinations.filter((d) => d.customized);
  if (own.length === 0) return null;
  return calendarText.calendar_customized_for({ channels: namesOf(own, channels, locale) });
}

export function closeNote({ close }: Entry, channels: Channels, locale: string): string | null {
  if (close.length === 0) return null;
  return calendarText.calendar_close_to({ channels: namesOf(close, channels, locale) });
}

export function clearedNote({ post }: Pick<Entry, 'post'>): string | null {
  return post.thumbnail?.original === 'cleared' ? m.video_cleared() : null;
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
  const notes = [
    customizedNote(entry, channels, locale),
    closeNote(entry, channels, locale),
    clearedNote(entry),
  ];
  const noted = notes.reduce<string>(
    (said, note) => (note === null ? said : calendarText.calendar_chip_note({ label: said, note })),
    label,
  );
  if (entry.post.tags.length === 0) return noted;
  const tags = list.format(entry.post.tags.map((tag) => tag.name));
  return calendarText.calendar_chip_tags({ label: noted, tags });
}
