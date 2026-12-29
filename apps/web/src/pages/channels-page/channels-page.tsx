import { channelsConnectStart } from '@kronaut/sdk';
import { Button, toast } from '@kronaut/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { lazy, type ReactNode, Suspense, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as channelsText } from '../../i18n/channels.ts';
import { ANALYTICS_ROLES } from '../../records/analytics/roles.ts';
import type { AddChannelProps } from '../../records/channels/add-channel.tsx';
import { type ConnectRequest, connectError } from '../../records/channels/connect-option.tsx';
import { useDisconnect } from '../../records/channels/disconnect.tsx';
import { PickChannels } from '../../records/channels/pick-channels.tsx';
import {
  type Channel,
  type Connectable,
  type Connectables,
  channelsQuery,
  connectableQuery,
  connectsByChat,
} from '../../records/channels/queries.ts';
import { SearchToasts } from '../../records/channels/search-toasts.tsx';
import { httpsUrl } from '../../records/posts/destinations.ts';
import { ChannelList } from './channel-card.tsx';
import { useNetworkSetup } from './use-network-setup.ts';

const AddChannelDialog = lazy(() =>
  import('../../records/channels/add-channel.tsx').then((module) => ({
    default: module.AddChannelDialog,
  })),
);

export interface ChannelsSearch {
  readonly connected?: string;
  readonly error?: string;
  readonly pick?: string;
}

const route = getRouteApi('/app/channels');

const HANDLE_HOST = /^@[^@\s]+@([^@\s]+)$/;

function instanceRequest(provider: string, handle: string | null): ConnectRequest | null {
  const instance = handle === null ? undefined : HANDLE_HOST.exec(handle)?.[1];
  return instance === undefined ? null : { provider, instance };
}

type ConnectFields = Pick<Connectable, 'instance' | 'loginHint'>;

const NO_FIELDS: ConnectFields = { instance: false, loginHint: false };

function reconnectRequest({ provider, handle }: Channel, fields: ConnectFields) {
  if (fields.instance) return instanceRequest(provider, handle);
  return fields.loginHint && handle !== null ? { provider, loginHint: handle } : { provider };
}

function reconnectFor(channel: Channel, connectable: Connectables): ConnectRequest | null {
  if (connectsByChat(connectable, channel.provider)) return null;
  const fields = connectable.items.find((option) => option.id === channel.provider) ?? NO_FIELDS;
  return reconnectRequest(channel, fields);
}

interface ConnectAttempt {
  readonly body: ConnectRequest;
  readonly fromForm: boolean;
}

function fieldError(error: unknown, attempt: ConnectAttempt): string | null {
  const { text, field } = connectError(error, attempt.body);
  return field && attempt.fromForm ? text : null;
}

function useConnect(workspaceId: string) {
  const client = useApiClient();
  return useMutation({
    mutationFn: async ({ body }: ConnectAttempt) =>
      (await channelsConnectStart({ client, path: { workspaceId }, body })).data,
    onSuccess: ({ authorizationUrl }) => {
      if (httpsUrl(authorizationUrl) === null) {
        toast(channelsText.channels_connect_bad_url(), 'destructive');
        return;
      }
      window.location.assign(authorizationUrl);
    },
    onError: (error, attempt) => {
      if (errorStatus(error) === 401 || fieldError(error, attempt) !== null) return;
      toast(connectError(error, attempt.body).text, 'destructive');
    },
  });
}

function PendingPick({ workspaceId }: { readonly workspaceId: string }) {
  const { pick } = route.useSearch();
  const navigate = useNavigate();
  if (pick === undefined) return null;
  const close = () => void navigate({ to: '/channels', search: {}, replace: true });
  return <PickChannels workspaceId={workspaceId} selectionId={pick} onClose={close} />;
}

function AddChannel(props: Omit<AddChannelProps, 'setup'>) {
  const setup = useNetworkSetup(props.workspaceId);
  return (
    <Suspense fallback={null}>
      <AddChannelDialog {...props} setup={setup} />
    </Suspense>
  );
}

function NoChannels({ addButton }: { readonly addButton: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-12 text-center">
      <h2 className="font-medium text-lg">{m.channels_empty_title()}</h2>
      {addButton === null ? null : (
        <>
          <p className="mb-2 text-muted-foreground text-sm">{channelsText.channels_empty_body()}</p>
          {addButton}
        </>
      )}
    </div>
  );
}

function Channels({ workspaceId, role }: { readonly workspaceId: string; readonly role: string }) {
  const client = useApiClient();
  const channels = useQuery({
    ...channelsQuery(client, workspaceId),
    select: (items) => items.filter((channel) => channel.status !== 'disconnected'),
  });
  const connectable = useQuery(connectableQuery(client, workspaceId));
  const connect = useConnect(workspaceId);
  const disconnect = useDisconnect(workspaceId);
  const canDisconnect = isManager(role);
  const search = route.useSearch();
  const [adding, setAdding] = useState<{ readonly initial: string | null } | null>(null);

  const providers = connectable.data;
  const startReconnect = (channel: Channel): (() => void) | null => {
    if (providers === undefined) return null;
    const request = reconnectFor(channel, providers);
    if (request !== null) return () => connect.mutate({ body: request, fromForm: false });
    return () => setAdding({ initial: channel.provider });
  };
  const reconnect = (channel: Channel) =>
    channel.status === 'needs_reauth' ? startReconnect(channel) : null;
  const errorFor = (provider: string): string | null => {
    const attempt = connect.variables;
    if (connect.error === null || attempt?.body.provider !== provider) return null;
    return fieldError(connect.error, attempt);
  };

  const addButton =
    providers === undefined ? null : (
      <Button onClick={() => setAdding({ initial: null })}>{channelsText.channels_add()}</Button>
    );

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-6">
      {search.connected === undefined && search.error === undefined ? null : (
        <SearchToasts channels={channels.data} />
      )}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl tracking-tight">{channelsText.channels_title()}</h1>
          <p className="text-muted-foreground text-sm">{channelsText.channels_subtitle()}</p>
        </div>
        {channels.data?.length === 0 ? null : addButton}
      </header>
      {channels.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {m.error_generic()}
        </p>
      ) : null}
      {channels.data === undefined ? null : channels.data.length === 0 ? (
        <NoChannels addButton={addButton} />
      ) : (
        <ChannelList
          channels={channels.data}
          workspaceId={workspaceId}
          cardFor={(channel) => ({
            channel,
            onReconnect: reconnect(channel),
            onAddInsights: startReconnect(channel),
            onDisconnect: canDisconnect ? () => disconnect.mutate(channel) : null,
            pending: connect.isPending,
            disconnecting: disconnect.isPending,
            queueWorkspace: isManager(role) ? workspaceId : null,
            metricsWorkspace: ANALYTICS_ROLES.has(role) ? workspaceId : null,
          })}
        />
      )}
      <PendingPick workspaceId={workspaceId} />
      {providers === undefined || adding === null ? null : (
        <AddChannel
          workspaceId={workspaceId}
          available={providers.items}
          connectPaths={providers.connectPaths}
          initial={adding.initial}
          pending={connect.isPending}
          connect={(body) => connect.mutate({ body, fromForm: true })}
          errorFor={errorFor}
          onClose={() => setAdding(null)}
        />
      )}
    </section>
  );
}

export function ChannelsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  if (workspace === undefined) return null;
  return <Channels workspaceId={workspace.id} role={workspace.role} />;
}
