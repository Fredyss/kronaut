import { linkShortenerConnect, linkShortenerRemove, linkShortenerUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { type Shortener, type ShortenerProvider, shortenerKey } from './queries.ts';

export interface ShortenerDraft {
  readonly provider: ShortenerProvider;
  readonly baseUrl: string;
  readonly baseUrlEdited: boolean;
  readonly domain: string;
  readonly domainEdited: boolean;
  readonly apiKey: string;
}

function domainOf(draft: ShortenerDraft) {
  const domain = draft.domain.trim();
  return { domain: domain === '' ? null : domain };
}

function changes(draft: ShortenerDraft) {
  const apiKey = draft.apiKey.trim();
  return {
    ...(draft.baseUrlEdited || apiKey !== '' ? { baseUrl: draft.baseUrl.trim() } : {}),
    ...(draft.domainEdited ? domainOf(draft) : {}),
    ...(apiKey === '' ? {} : { apiKey }),
  };
}

function useStored(workspaceId: string, onDone: () => void) {
  const queryClient = useQueryClient();
  const queryKey = shortenerKey(workspaceId);
  return {
    refresh: () => [queryKey],
    saved: (shortener: Shortener | null, text: string) => {
      queryClient.setQueryData(queryKey, shortener);
      toast(text);
      onDone();
    },
  };
}

export function useSaveShortener(workspaceId: string, connected: boolean, onDone: () => void) {
  const { refresh, saved } = useStored(workspaceId, onDone);
  const path = { workspaceId };
  const update = useKeyedWrite(
    {
      kind: 'replace',
      request: (draft: ShortenerDraft) => ({ path, body: changes(draft) }),
      route: (client, keyed) => linkShortenerUpdate({ client, ...keyed }),
    },
    {
      refresh,
      done: (shortener) => saved(shortener, settingsText.settings_short_links_saved()),
      report: 'inline',
    },
  );
  const create = useKeyedWrite(
    {
      kind: 'create',
      request: (draft: ShortenerDraft) => ({
        path,
        body: {
          ...(draft.provider === 'kutt' ? { baseUrl: draft.baseUrl.trim() } : {}),
          ...domainOf(draft),
          provider: draft.provider,
          apiKey: draft.apiKey.trim(),
        },
      }),
      route: (client, keyed) => linkShortenerConnect({ client, ...keyed }),
    },
    {
      refresh,
      done: (shortener) => saved(shortener, settingsText.settings_short_links_connected()),
      report: 'inline',
    },
  );
  return connected ? update : create;
}

export function useRemoveShortener(workspaceId: string, onDone: () => void) {
  const { refresh, saved } = useStored(workspaceId, onDone);
  return useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path: { workspaceId } }),
      route: (client, keyed) => linkShortenerRemove({ client, ...keyed }),
    },
    {
      refresh,
      done: () => saved(null, settingsText.settings_short_links_removed()),
      report: 'toast',
    },
  );
}
