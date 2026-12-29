import {
  providerAppsDisable,
  providerAppsRegister,
  providerAppsReplaceSecret,
  providerAppsSaveBotToken,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { connectableKey } from '../../base/api/connectable-key.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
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
    refresh: () => [queryKey, connectableKey(workspaceId)],
  };
}

export function useRegisterApp(workspaceId: string, provider: string) {
  const cache = useAppsCache(workspaceId);
  return useKeyedWrite(
    {
      kind: 'create',
      request: (draft: AppDraft) => ({
        path: { workspaceId },
        body: {
          provider,
          clientId: draft.clientId.trim(),
          clientSecret: draft.clientSecret.trim(),
        },
      }),
      route: (client, keyed) => providerAppsRegister({ client, ...keyed }),
    },
    {
      refresh: cache.refresh,
      done: (app) => {
        cache.saved(app);
        toast(settingsText.settings_workspace_apps_registered());
      },
      report: 'inline',
    },
  );
}

function savedApp(cache: ReturnType<typeof useAppsCache>, text: () => string, onDone: () => void) {
  return (app: WorkspaceApp) => {
    cache.saved(app);
    toast(text());
    onDone();
  };
}

export function useReplaceSecret(workspaceId: string, provider: string, onDone: () => void) {
  const cache = useAppsCache(workspaceId);
  const saved = () => settingsText.settings_workspace_apps_secret_replaced();
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (clientSecret: string) => ({
        path: { workspaceId, provider },
        body: { clientSecret: clientSecret.trim() },
      }),
      route: (client, keyed) => providerAppsReplaceSecret({ client, ...keyed }),
    },
    { refresh: cache.refresh, done: savedApp(cache, saved, onDone), report: 'inline' },
  );
}

export function useSaveBotToken(workspaceId: string, provider: string, onDone: () => void) {
  const cache = useAppsCache(workspaceId);
  const saved = () => settingsText.settings_workspace_apps_bot_saved();
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (botToken: string) => ({
        path: { workspaceId, provider },
        body: { botToken: botToken.trim() },
      }),
      route: (client, keyed) => providerAppsSaveBotToken({ client, ...keyed }),
    },
    { refresh: cache.refresh, done: savedApp(cache, saved, onDone), report: 'inline' },
  );
}

export function useDisableApp(workspaceId: string, provider: string) {
  const cache = useAppsCache(workspaceId);
  return useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path: { workspaceId, provider } }),
      route: (client, keyed) => providerAppsDisable({ client, ...keyed }),
    },
    {
      refresh: cache.refresh,
      done: () => {
        cache.disabled(provider);
        toast(settingsText.settings_workspace_apps_disabled());
      },
      report: 'toast',
    },
  );
}
