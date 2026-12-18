import { channelsSetShortenLinks } from '@kronaut/sdk';
import { Switch, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { type Channel, channelsKey } from '../../records/channels/queries.ts';
import { shortenerQuery } from './queries.ts';

export function useSetShortenLinks(workspaceId: string, channelId: string) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (shortenLinks: boolean) => ({
        path: { workspaceId, channelId },
        body: { shortenLinks },
      }),
      route: (client, keyed) => channelsSetShortenLinks({ client, ...keyed }),
    },
    {
      refresh: () => [channelsKey(workspaceId)],
      done: (_result, on) =>
        toast(on ? m.channels_shorten_links_on() : m.channels_shorten_links_off()),
      report: 'toast',
    },
  );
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
