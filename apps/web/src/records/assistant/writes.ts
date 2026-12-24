import { assistantUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { assistantKey } from './queries.ts';
import { SHOWN_LIST } from './shown-list.ts';

export function useSwitchAssistant(workspaceId: string) {
  const queryClient = useQueryClient();
  const queryKey = assistantKey(workspaceId);
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (on: boolean) => ({
        path: { workspaceId },
        body: on ? { on, ...SHOWN_LIST } : { on },
      }),
      route: (client, keyed) => assistantUpdate({ client, ...keyed }),
    },
    {
      refresh: () => [queryKey],
      done: (status, on) => {
        queryClient.setQueryData(queryKey, status);
        toast(
          on
            ? settingsText.settings_assistant_turned_on()
            : settingsText.settings_assistant_turned_off(),
        );
      },
      report: 'toast',
      says: {
        codes: { conflict: () => settingsText.settings_assistant_outdated() },
        details: { not_configured: () => settingsText.settings_assistant_not_configured() },
      },
    },
  );
}
