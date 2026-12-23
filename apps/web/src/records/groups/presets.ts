import { groupsSetSavedText, groupsUpdateChannelSettings } from '@kronaut/sdk';
import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import type { Says } from '../../base/api/write-failure.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { type Group, groupsKey } from './queries.ts';

export type PresetSettings = Group['channelSettings'][number]['settings'];

const TEXT_SAYS: Says = {
  details: { not_found: () => settingsText.settings_group_preset_text_gone() },
};

const NONE: PresetSettings = {};

export function presetSettings(group: Group, channelId: string): PresetSettings {
  return group.channelSettings.find((entry) => entry.channelId === channelId)?.settings ?? NONE;
}

function useStoreGroup(workspaceId: string) {
  const queryClient = useQueryClient();
  return (saved: Group) =>
    queryClient.setQueryData<Group[]>(groupsKey(workspaceId), (groups) =>
      groups?.map((group) => (group.id === saved.id ? saved : group)),
    );
}

export function useGroupSavedText(
  workspaceId: string,
  groupId: string,
  related: readonly QueryKey[],
) {
  const store = useStoreGroup(workspaceId);
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (savedTextId: string | null) => ({
        path: { workspaceId, groupId },
        body: { savedTextId },
      }),
      route: (client, keyed) => groupsSetSavedText({ client, ...keyed }),
    },
    {
      refresh: () => [groupsKey(workspaceId), ...related],
      done: store,
      report: 'inline',
      says: TEXT_SAYS,
    },
  );
}

export function useGroupChannelSettings(workspaceId: string, groupId: string, channelId: string) {
  const store = useStoreGroup(workspaceId);
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (settings: PresetSettings) => ({
        path: { workspaceId, groupId, channelId },
        body: { settings },
      }),
      route: (client, keyed) => groupsUpdateChannelSettings({ client, ...keyed }),
    },
    {
      refresh: () => [groupsKey(workspaceId)],
      done: store,
      report: 'inline',
    },
  );
}
