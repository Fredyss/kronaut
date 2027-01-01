import { channelsSetSignature } from '@kronaut/sdk';
import { Select, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { m } from '../../i18n/channels.ts';
import { type Channel, channelsKey } from '../../records/channels/queries.ts';
import { savedTextsKey, savedTextsQuery } from './saved-texts.ts';

interface SignatureSelectProps {
  readonly workspaceId: string;
  readonly channel: Channel;
}

export function useSetSignature(workspaceId: string, channelId: string) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (savedTextId: string | null) => ({
        path: { workspaceId, channelId },
        body: { savedTextId },
      }),
      route: (client, keyed) => channelsSetSignature({ client, ...keyed }),
    },
    {
      refresh: () => [channelsKey(workspaceId), savedTextsKey(workspaceId)],
      done: () => toast(m.channels_signature_saved()),
      report: 'toast',
    },
  );
}

function SignatureSelect({ workspaceId, channel }: SignatureSelectProps) {
  const client = useApiClient();
  const id = useId();
  const texts = useQuery(savedTextsQuery(client, workspaceId)).data ?? [];
  const save = useSetSignature(workspaceId, channel.id);
  const { signature } = channel;
  const options =
    signature === null || texts.some((text) => text.id === signature.id)
      ? texts
      : [signature, ...texts];
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <label htmlFor={id} className="text-muted-foreground">
        {m.channels_signature()}
      </label>
      <Select
        id={id}
        value={signature?.id ?? ''}
        disabled={save.isPending}
        onChange={(event) => save.mutate(event.currentTarget.value || null)}
        className="max-w-[min(100%,14rem)]"
      >
        <option value="">{m.channels_signature_none()}</option>
        {options.map((text) => (
          <option key={text.id} value={text.id}>
            {text.name}
          </option>
        ))}
      </Select>
    </div>
  );
}

export function ChannelSignature({ channel }: { readonly channel: Channel }) {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  if (workspace !== undefined && isManager(workspace.role)) {
    return <SignatureSelect workspaceId={workspace.id} channel={channel} />;
  }
  if (channel.signature === null) return null;
  return (
    <span className="truncate text-muted-foreground text-sm">
      {m.channels_signature_named({ name: channel.signature.name })}
    </span>
  );
}
