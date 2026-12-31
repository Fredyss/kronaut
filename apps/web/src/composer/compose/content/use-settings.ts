import { useState } from 'react';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Destination } from '../../../records/posts/queries.ts';
import type { OpenedForm } from '../from-post.ts';
import { DISCORD_DEFAULT } from './discord.ts';
import { PINTEREST_DEFAULT } from './pinterest.ts';
import { YOUTUBE_DEFAULT } from './youtube/youtube.ts';

export type Settings = Destination['settings'];

const DEFAULTS: Readonly<Record<string, Settings>> = {
  discord: DISCORD_DEFAULT,
  discord_bot: DISCORD_DEFAULT,
  pinterest: PINTEREST_DEFAULT,
  youtube: YOUTUBE_DEFAULT,
};
const NONE: ReadonlyMap<string, Settings> = new Map();
const UNTOUCHED: ReadonlyMap<string, unknown> = new Map();

function changedFields(from: Settings, to: Settings): [string, unknown][] {
  return [...new Set([...Object.keys(from), ...Object.keys(to)])]
    .filter((field) => from[field] !== to[field])
    .map((field) => [field, to[field]]);
}

export function useSettings(seed?: OpenedForm) {
  const [changes, setChanges] = useState<ReadonlyMap<string, ReadonlyMap<string, unknown>>>(
    new Map(),
  );
  const [presets, setPresets] = useState(NONE);
  const settingsOf = ({ id, provider }: Channel): Settings | undefined => {
    if (!Object.hasOwn(DEFAULTS, provider)) return undefined;
    const start = presets.get(id) ?? seed?.settings.get(id) ?? DEFAULTS[provider] ?? {};
    const fields = new Map(Object.entries(start));
    for (const [field, value] of changes.get(id) ?? UNTOUCHED) {
      if (value === undefined) fields.delete(field);
      else fields.set(field, value);
    }
    return Object.fromEntries(fields);
  };
  return {
    settingsOf,
    setSettings(channel: Channel, settings: Settings) {
      const changed = changedFields(settingsOf(channel) ?? {}, settings);
      setChanges((current) => {
        const fields = new Map([...(current.get(channel.id) ?? UNTOUCHED), ...changed]);
        return new Map(current).set(channel.id, fields);
      });
    },
    presetSettings({ id, provider }: Channel, settings: Settings) {
      setPresets((current) => new Map(current).set(id, { ...DEFAULTS[provider], ...settings }));
    },
    dropPresets(channelIds: readonly string[]) {
      setPresets((current) => new Map([...current].filter(([id]) => !channelIds.includes(id))));
    },
  };
}
