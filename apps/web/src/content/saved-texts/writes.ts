import { savedTextsCreate, savedTextsDelete, savedTextsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { channelsKey } from '../../records/channels/queries.ts';
import { groupsKey } from '../../records/groups/queries.ts';
import { SAVED_TEXT_SAYS } from './error.ts';
import { savedTextsKey } from './saved-texts.ts';

interface SavedTextBody {
  readonly name: string;
  readonly doc: { readonly [key: string]: unknown };
}

const touched = (workspaceId: string) => () => [
  savedTextsKey(workspaceId),
  channelsKey(workspaceId),
  groupsKey(workspaceId),
];

export function useCreateSavedText(workspaceId: string, onDone: () => void) {
  return useKeyedWrite(
    {
      kind: 'create',
      request: (body: SavedTextBody) => ({ path: { workspaceId }, body }),
      route: (client, keyed) => savedTextsCreate({ client, ...keyed }),
    },
    {
      refresh: touched(workspaceId),
      done: () => {
        toast(settingsText.settings_saved_text_saved());
        onDone();
      },
      report: 'toast',
      says: SAVED_TEXT_SAYS,
    },
  );
}

export function useSavedTextWrites(
  workspaceId: string,
  savedTextId: string,
  onDeleted: () => void,
) {
  const path = { workspaceId, savedTextId };
  const update = useKeyedWrite(
    {
      kind: 'replace',
      request: (body: SavedTextBody) => ({ path, body }),
      route: (client, keyed) => savedTextsUpdate({ client, ...keyed }),
    },
    {
      refresh: touched(workspaceId),
      done: () => toast(settingsText.settings_saved_text_saved()),
      report: 'toast',
      says: SAVED_TEXT_SAYS,
    },
  );
  const remove = useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path }),
      route: (client, keyed) => savedTextsDelete({ client, ...keyed }),
    },
    {
      refresh: touched(workspaceId),
      done: () => {
        toast(settingsText.settings_saved_text_deleted());
        onDeleted();
      },
      report: 'toast',
      says: SAVED_TEXT_SAYS,
    },
  );
  return { update, remove };
}
