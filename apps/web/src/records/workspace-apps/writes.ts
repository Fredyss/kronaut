import {
  type Client,
  providerAppsDisable,
  providerAppsRegister,
  providerAppsReplaceSecret,
  providerAppsSaveBotToken,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey, type WriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { type WorkspaceApp, type WorkspaceApps, workspaceAppsKey } from './queries.ts';

export interface AppDraft {
  readonly clientId: string;
  readonly clientSecret: string;
}

function useAppsCache(workspaceId: string) {
  const queryClient = useQueryClient();
  const queryKey = workspaceAppsKey(workspaceId);
  const update = (change: (items: readonly WorkspaceApp[]) => WorkspaceApp[]) =>
    queryClient.setQueryData<WorkspaceApps>(queryKey, (current) =>
      current === undefined ? current : { ...current, items: change(current.items) },
    );
  return {
    saved: (app: WorkspaceApp) =>
      update((items) => [
        app,
        ...items.filter((item) => item.provider !== app.provider || item.clientId !== app.clientId),
      ]),
    disabled: (provider: string) =>
      update((items) =>
        items.map((item) =>
          item.provider === provider && item.status !== 'disabled'
            ? { ...item, status: 'disabled' as const }
            : item,
        ),
      ),
    refetch: () => queryClient.invalidateQueries({ queryKey }),
  };
}

export function useRegisterApp(workspaceId: string, provider: string) {
  const client = useApiClient();
  const cache = useAppsCache(workspaceId);
  const key = useWriteKey('create');
  return useMutation({
    mutationFn: async (draft: AppDraft) => {
      const body = {
        provider,
        clientId: draft.clientId.trim(),
        clientSecret: draft.clientSecret.trim(),
      };
      const request = { path: { workspaceId }, body };
      return (await key.send(request, (keyed) => providerAppsRegister({ client, ...keyed }))).data;
    },
    onError: (error) => key.failed(error),
    onSuccess: (app) => {
      key.done();
      cache.saved(app);
      toast(settingsText.settings_workspace_apps_registered());
    },
    onSettled: cache.refetch,
  });
}

interface AppWrite {
  send(client: Client, value: string, key: WriteKey): Promise<WorkspaceApp>;
  saved(): string;
  onDone(): void;
}

function useSaveApp(workspaceId: string, write: AppWrite) {
  const client = useApiClient();
  const cache = useAppsCache(workspaceId);
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: (value: string) => write.send(client, value, key),
    onSuccess: (app) => {
      key.done();
      cache.saved(app);
      toast(write.saved());
      write.onDone();
    },
    onError: (error) => key.failed(error),
    onSettled: cache.refetch,
  });
}

export function useReplaceSecret(workspaceId: string, provider: string, onDone: () => void) {
  const path = { workspaceId, provider };
  return useSaveApp(workspaceId, {
    send: async (client, clientSecret, key) => {
      const body = { clientSecret: clientSecret.trim() };
      return (
        await key.send({ path, body }, (keyed) => providerAppsReplaceSecret({ client, ...keyed }))
      ).data;
    },
    saved: () => settingsText.settings_workspace_apps_secret_replaced(),
    onDone,
  });
}

export function useSaveBotToken(workspaceId: string, provider: string, onDone: () => void) {
  const path = { workspaceId, provider };
  return useSaveApp(workspaceId, {
    send: async (client, botToken, key) => {
      const body = { botToken: botToken.trim() };
      return (
        await key.send({ path, body }, (keyed) => providerAppsSaveBotToken({ client, ...keyed }))
      ).data;
    },
    saved: () => settingsText.settings_workspace_apps_bot_saved(),
    onDone,
  });
}

export function useDisableApp(workspaceId: string, provider: string) {
  const client = useApiClient();
  const cache = useAppsCache(workspaceId);
  const key = useWriteKey('delete');
  return useMutation({
    mutationFn: async () => {
      const path = { workspaceId, provider };
      await key.send({ path }, (keyed) => providerAppsDisable({ client, ...keyed }));
    },
    onSuccess: () => {
      key.done();
      cache.disabled(provider);
      toast(settingsText.settings_workspace_apps_disabled());
    },
    onError: (error) => {
      key.failed(error);
      if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    onSettled: cache.refetch,
  });
}
