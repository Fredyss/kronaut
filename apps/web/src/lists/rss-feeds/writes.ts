import { rssFeedsCreate, rssFeedsDelete, rssFeedsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { type FeedMode, rssFeedsKey } from './feeds.ts';

export interface FeedBody {
  readonly url: string;
  readonly name: string;
  readonly channelIds: readonly string[];
  readonly mode: FeedMode;
  readonly template: string;
}

const sent = (input: FeedBody) => ({ ...input, channelIds: [...input.channelIds] });

export function useSaveFeed(workspaceId: string, feedId: string | null, onDone: () => void) {
  const effects = {
    refresh: () => [rssFeedsKey(workspaceId)],
    done: () => {
      toast(settingsText.settings_feed_saved());
      onDone();
    },
    report: 'inline',
  } as const;
  const create = useKeyedWrite(
    {
      kind: 'create',
      request: (input: FeedBody) => ({ path: { workspaceId }, body: sent(input) }),
      route: (client, keyed) => rssFeedsCreate({ client, ...keyed }),
    },
    effects,
  );
  const update = useKeyedWrite(
    {
      kind: 'replace',
      request: (input: FeedBody) => ({
        path: { workspaceId, feedId: feedId ?? '' },
        body: sent(input),
      }),
      route: (client, keyed) => rssFeedsUpdate({ client, ...keyed }),
    },
    effects,
  );
  return feedId === null ? create : update;
}

export function useFeedWrites(workspaceId: string, feedId: string, onDeleted: () => void) {
  const path = { workspaceId, feedId };
  const refresh = () => [rssFeedsKey(workspaceId)];
  const pause = useKeyedWrite(
    {
      kind: 'replace',
      request: (paused: boolean) => ({ path, body: { paused } }),
      route: (client, keyed) => rssFeedsUpdate({ client, ...keyed }),
    },
    {
      refresh,
      done: (_result, paused) =>
        toast(
          paused ? settingsText.settings_feed_paused_toast() : settingsText.settings_feed_resumed(),
        ),
      report: 'toast',
    },
  );
  const remove = useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path }),
      route: (client, keyed) => rssFeedsDelete({ client, ...keyed }),
    },
    {
      refresh,
      done: () => {
        toast(settingsText.settings_feed_deleted());
        onDeleted();
      },
      report: 'toast',
    },
  );
  return { pause, remove };
}
