import { channelsSetShortenLinks } from '@kronaut/sdk';
import { Switch, toast } from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { type Channel, channelsKey } from '../../records/channels/queries.ts';
import { shortenerQuery } from './queries.ts';

export function useSetShortenLinks(workspaceId: string, channelId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (shortenLinks: boolean) => {
      const request = { path: { workspaceId, channelId }, body: { shortenLinks } };
      await key.send(request, (keyed) => channelsSetShortenLinks({ client, ...keyed }));
    },
    onSuccess: (_data, on) => {
      key.done();
      toast(on ? m.channels_shorten_links_on() : m.channels_shorten_links_off());
    },
    onError: (error) => {
      key.failed(error);
      if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: channelsKey(workspaceId) }),
  });
}

function ShortenSwitch({ workspaceId, channel }: { workspaceId: string; channel: Channel }) {
  const client = useApiClient();
  const labelId = useId();
  const shortener = useQuery(shortenerQuery(client, workspaceId)).data;
  const save = useSetShortenLinks(workspaceId, channel.id);
  if (shortener == null) return null;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span id={labelId} className="text-muted-foreground">
        {m.channels_shorten_links()}
      </span>
      <Switch
        aria-labelledby={labelId}
        checked={save.isPending ? save.variables : channel.shortenLinks}
        disabled={save.isPending}
        onCheckedChange={(on) => save.mutate(on)}
      />
    </div>
  );
}

export function ChannelShortenLinks({ channel }: { readonly channel: Channel }) {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  if (workspace === undefined || !isManager(workspace.role)) return null;
  return <ShortenSwitch workspaceId={workspace.id} channel={channel} />;
}
