import { rssFeedsCreate, rssFeedsDelete, rssFeedsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { type FeedMode, rssFeedsKey } from './feeds.ts';

export interface FeedBody {
  readonly url: string;
  readonly name: string;
  readonly channelIds: readonly string[];
  readonly mode: FeedMode;
  readonly template: string;
}

function reportFailure(error: unknown): void {
  if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
}

function useInvalidate(workspaceId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: rssFeedsKey(workspaceId) });
}

export function useSaveFeed(workspaceId: string, feedId: string | null, onDone: () => void) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const create = useWriteKey('create');
  const update = useWriteKey('replace');
  const key = feedId === null ? create : update;
  return useMutation({
    mutationFn: async (input: FeedBody) => {
      const body = { ...input, channelIds: [...input.channelIds] };
      if (feedId === null) {
        await key.send({ path: { workspaceId }, body }, (keyed) =>
          rssFeedsCreate({ client, ...keyed }),
        );
      } else {
        await key.send({ path: { workspaceId, feedId }, body }, (keyed) =>
          rssFeedsUpdate({ client, ...keyed }),
        );
      }
    },
    onSuccess: () => {
      key.done();
      toast(settingsText.settings_feed_saved());
      onDone();
    },
    onError: (error) => key.failed(error),
    onSettled: settled,
  });
}

export function useFeedWrites(workspaceId: string, feedId: string, onDeleted: () => void) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const path = { workspaceId, feedId };
  const pauseKey = useWriteKey('replace');
  const removeKey = useWriteKey('delete');
  const pause = useMutation({
    mutationFn: async (paused: boolean) => {
      const body = { paused };
      await pauseKey.send({ path, body }, (keyed) => rssFeedsUpdate({ client, ...keyed }));
    },
    onSuccess: (_data, paused) => {
      pauseKey.done();
      toast(
        paused ? settingsText.settings_feed_paused_toast() : settingsText.settings_feed_resumed(),
      );
    },
    onError: (error) => {
      pauseKey.failed(error);
      reportFailure(error);
    },
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async () => {
      await removeKey.send({ path }, (keyed) => rssFeedsDelete({ client, ...keyed }));
    },
    onSuccess: () => {
      removeKey.done();
      toast(settingsText.settings_feed_deleted());
      onDeleted();
    },
    onError: (error) => {
      removeKey.failed(error);
      reportFailure(error);
    },
    onSettled: settled,
  });
  return { pause, remove };
}
