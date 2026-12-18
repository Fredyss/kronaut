import { groupsCreate, groupsDelete, groupsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import type { QueryKey } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { failureText, type Says } from '../../base/api/write-failure.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { groupsKey } from './queries.ts';

const GROUP_SAYS: Says = {
  codes: { group_name_taken: () => settingsText.settings_group_name_taken() },
  details: { name_invalid: () => settingsText.settings_group_name_invalid() },
};

export function groupError(error: unknown): string {
  return failureText(error, GROUP_SAYS);
}

export function useCreateGroup(workspaceId: string, onCreated: () => void) {
  return useKeyedWrite(
    {
      kind: 'create',
      request: (name: string) => ({ path: { workspaceId }, body: { name } }),
      route: (client, keyed) => groupsCreate({ client, ...keyed }),
    },
    {
      refresh: () => [groupsKey(workspaceId)],
      done: ({ name }) => {
        toast(settingsText.settings_group_created({ name }));
        onCreated();
      },
      report: 'inline',
    },
  );
}

export interface GroupWriteEffects {
  readonly deleteTouches: readonly QueryKey[];
  onDeleted(): void;
}

export function useGroupWrites(workspaceId: string, groupId: string, effects: GroupWriteEffects) {
  const path = { workspaceId, groupId };
  const rename = useKeyedWrite(
    {
      kind: 'replace',
      request: (name: string) => ({ path, body: { name } }),
      route: (client, keyed) => groupsUpdate({ client, ...keyed }),
    },
    {
      refresh: () => [groupsKey(workspaceId)],
      done: () => toast(settingsText.settings_group_saved()),
      report: 'toast',
      says: GROUP_SAYS,
    },
  );
  const remove = useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path }),
      route: (client, keyed) => groupsDelete({ client, ...keyed }),
    },
    {
      refresh: () => [groupsKey(workspaceId), ...effects.deleteTouches],
      done: () => {
        toast(settingsText.settings_group_deleted());
        effects.onDeleted();
      },
      report: 'toast',
      says: GROUP_SAYS,
    },
  );
  return { rename, remove };
}
