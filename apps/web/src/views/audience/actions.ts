import { audienceCheck, audienceRemove, audienceSetDone } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { failureOf, refusedText, type Says } from '../../base/api/write-failure.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m as main } from '../../base/locale/i18n.ts';
import { m } from '../../i18n/audience.ts';
import {
  type AudienceChannel,
  type AudienceComment,
  audienceKey,
  listKey,
  summaryQuery,
} from './queries.ts';

const SAYS: Says = {
  codes: {
    not_found: () => m.audience_gone(),
    version_conflict: () => m.audience_text_changed(),
    rate_limited: () => m.audience_check_recent(),
  },
};

function tell(error: unknown): void {
  const failure = failureOf(error, SAYS);
  if (failure.class === 'reauth') return;
  toast(refusedText(failure) ?? main.error_unconfirmed(), 'destructive');
}

function useRefresh(workspaceId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: audienceKey(workspaceId) });
}

// The list is read again after a refusal too, because it then shows something that isn't so any more.
export function useSetDone(workspaceId: string, comment: AudienceComment) {
  const client = useApiClient();
  const refresh = useRefresh(workspaceId);
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (done: boolean) => {
      const path = { workspaceId, commentId: comment.id };
      const body = { version: comment.version, done };
      return await key.send({ path, body }, (keyed) => audienceSetDone({ client, ...keyed }));
    },
    onSuccess: () => key.done(),
    onError: (error) => {
      key.failed(error);
      tell(error);
    },
    onSettled: refresh,
  });
}

export function useRemove(workspaceId: string, commentId: string) {
  const client = useApiClient();
  const refresh = useRefresh(workspaceId);
  const key = useWriteKey('delete');
  return useMutation({
    mutationFn: () =>
      key.send({ path: { workspaceId, commentId } }, (keyed) =>
        audienceRemove({ client, ...keyed }),
      ),
    onSuccess: () => {
      key.done();
      toast(m.audience_removed());
    },
    onError: (error) => {
      key.failed(error);
      tell(error);
    },
    onSettled: refresh,
  });
}

const LOOK_MS = 3000;
const PATIENCE_MS = 90_000;

interface Watched {
  // When each channel had been read last, as the page showed it when the check began.
  readonly before: ReadonlyMap<string, string | null>;
  readonly until: number;
}

const readSince = (channels: readonly AudienceChannel[], { before }: Watched): boolean =>
  [...before].every(([id, lastReadAt]) =>
    channels.some((channel) => channel.accountId === id && channel.lastReadAt !== lastReadAt),
  );

// The network can refuse a channel that looked readable, and only a person can change that.
function whyNot(channels: readonly AudienceChannel[], { before }: Watched): string {
  const refused = channels.some(({ accountId, reconnect }) => reconnect && before.has(accountId));
  return refused ? m.audience_check_reconnect() : m.audience_check_slow();
}

// Which channels the server took on to read, and which it can't read until they are connected again.
export function useAskForCheck(workspaceId: string, channelId: string | undefined) {
  const client = useApiClient();
  const key = useWriteKey('repeatable-create');
  return useMutation({
    mutationFn: async () => {
      const request = { path: { workspaceId }, body: channelId === undefined ? {} : { channelId } };
      const answer = await key.send(request, (keyed) => audienceCheck({ client, ...keyed }));
      return answer.data;
    },
    onSuccess: () => key.done(),
    onError: (error) => {
      key.failed(error);
      tell(error);
    },
  });
}

// Asks the server to read the network, then waits until it says that it did.
export function useCheck(workspaceId: string, channelId: string | undefined) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [watched, setWatched] = useState<Watched | null>(null);
  const { data, dataUpdatedAt, errorUpdatedAt } = useQuery({
    ...summaryQuery(client, workspaceId),
    ...(watched === null ? {} : { refetchInterval: LOOK_MS }),
  });
  const lookedAt = Math.max(dataUpdatedAt, errorUpdatedAt);
  useEffect(() => {
    if (watched === null || data === undefined) return;
    const done = readSince(data.channels, watched);
    if (!done && lookedAt < watched.until) return;
    setWatched(null);
    toast(done ? m.audience_check_done() : whyNot(data.channels, watched));
    void queryClient.invalidateQueries({ queryKey: listKey(workspaceId) });
  }, [watched, data, lookedAt, queryClient, workspaceId]);
  const ask = useAskForCheck(workspaceId, channelId);
  const check = () => {
    const before = new Map(data?.channels.map((one) => [one.accountId, one.lastReadAt]));
    ask.mutate(undefined, {
      onSuccess: ({ channelIds: asked, reconnectIds }) => {
        if (asked.length === 0)
          toast(
            reconnectIds.length > 0 ? m.audience_check_reconnect() : m.audience_check_nothing(),
          );
        else
          setWatched({
            before: new Map(asked.map((id) => [id, before.get(id) ?? null])),
            until: Date.now() + PATIENCE_MS,
          });
      },
    });
  };
  return { check, checking: ask.isPending || watched !== null };
}
