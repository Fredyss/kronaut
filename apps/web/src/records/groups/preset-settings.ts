import type { Group } from './queries.ts';

export type PresetSettings = Group['channelSettings'][number]['settings'];

const NONE: PresetSettings = {};

export function presetSettings(group: Group, channelId: string): PresetSettings {
  return group.channelSettings.find((entry) => entry.channelId === channelId)?.settings ?? NONE;
}
