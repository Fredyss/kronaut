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
import { isSignedIn } from '../../base/api/me.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m as settingsText } from '../../i18n/settings.ts';

export type EmailPreferences = NotificationsPreferencesResponse['email'];

export interface PreferencesOf {
  readonly workspaceId: string;
  readonly userId: string;
}

// Each person has their own switches, and another tab can bring somebody else under this page.
export function emailPreferencesKey({ workspaceId, userId }: PreferencesOf) {
  return ['notification-preferences', workspaceId, userId] as const;
}

export function emailPreferencesQuery(client: Client, whose: PreferencesOf) {
  const { workspaceId } = whose;
  return queryOptions({
    queryKey: emailPreferencesKey(whose),
    queryFn: async () =>
      (await notificationsPreferences({ client, path: { workspaceId } })).data.email,
    staleTime: 60_000,
  });
}

interface EmailToggle {
  readonly key: keyof EmailPreferences;
  readonly on: boolean;
}

export function useSaveEmailPreferences(whose: PreferencesOf) {
  const { workspaceId, userId } = whose;
  const client = useApiClient();
  const queryClient = useQueryClient();
  const writeKey = useWriteKey('replace');
  const { queryKey } = emailPreferencesQuery(client, whose);
  const flip = ({ key, on }: EmailToggle, of: PreferencesOf) =>
    queryClient.setQueryData<EmailPreferences>(emailPreferencesKey(of), (old) =>
      old === undefined ? old : { ...old, [key]: on },
    );
  // Signing out drops the switches, so later ones are not those that were flipped.
  const switchesOf = (of: PreferencesOf) =>
    queryClient.getQueryCache().find({ queryKey: emailPreferencesKey(of) });
  return useMutation({
    // One PUT at a time, each built from the cache when it starts, so overlapping toggles cannot undo each other.
    scope: { id: `notification-preferences:${workspaceId}` },
    mutationFn: async () => {
      if (!isSignedIn(queryClient, userId)) throw new Error('somebody else has signed in');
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
      const flipped = { whose, switches: switchesOf(whose) };
      await queryClient.cancelQueries({ queryKey });
      flip(toggle, whose);
      return flipped;
    },
    onSuccess: () => writeKey.done(),
    onError: (error, toggle, flipped) => {
      writeKey.failed(error);
      // Not `whose`: by now it can be the next person.
      if (flipped === undefined || flipped.switches !== switchesOf(flipped.whose)) return;
      flip({ key: toggle.key, on: !toggle.on }, flipped.whose);
      if (isUnauthenticated(error) || !isSignedIn(queryClient, flipped.whose.userId)) return;
      toast(settingsText.settings_email_failed(), 'destructive');
    },
  });
}
