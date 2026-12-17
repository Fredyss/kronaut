import {
  type Client,
  type NotificationsPreferencesResponse,
  notificationsPreferences,
  notificationsPreferencesUpdate,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m as settingsText } from '../../i18n/settings.ts';

export type EmailPreferences = NotificationsPreferencesResponse['email'];

export function emailPreferencesKey(workspaceId: string) {
  return ['notification-preferences', workspaceId] as const;
}

export function emailPreferencesQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: emailPreferencesKey(workspaceId),
    queryFn: async () =>
      (await notificationsPreferences({ client, path: { workspaceId } })).data.email,
    staleTime: 60_000,
  });
}

export interface EmailToggle {
  readonly key: keyof EmailPreferences;
  readonly on: boolean;
}

export function useSaveEmailPreferences(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const writeKey = useWriteKey('replace');
  const { queryKey } = emailPreferencesQuery(client, workspaceId);
  const flip = ({ key, on }: EmailToggle) =>
    queryClient.setQueryData(queryKey, (old) => (old === undefined ? old : { ...old, [key]: on }));
  return useMutation({
    // One PUT at a time, each built from the cache when it starts, so overlapping toggles cannot undo each other.
    scope: { id: `notification-preferences:${workspaceId}` },
    mutationFn: async () => {
      const email = queryClient.getQueryData(queryKey);
      if (email === undefined) throw new Error('preferences not loaded');
      const body = { email };
      const request = { path: { workspaceId }, body };
      return (
        await writeKey.send(request, (keyed) =>
          notificationsPreferencesUpdate({ client, ...keyed }),
        )
      ).data.email;
    },
    onMutate: async (toggle: EmailToggle) => {
      await queryClient.cancelQueries({ queryKey });
      flip(toggle);
    },
    onSuccess: () => writeKey.done(),
    onError: (error, toggle) => {
      writeKey.failed(error);
      flip({ key: toggle.key, on: !toggle.on });
      if (!isUnauthenticated(error)) toast(settingsText.settings_email_failed(), 'destructive');
    },
  });
}
