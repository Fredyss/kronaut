import {
  analyticsChannelMetrics,
  type ChannelsListResponse,
  type ChannelsProvidersResponse,
  type Client,
  channelsList,
  channelsProviders,
} from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { connectableKey } from '../../base/api/connectable-key.ts';
import { providerUi } from '../../base/providers/ui.ts';

export type Channel = ChannelsListResponse['items'][number];
export type Connectables = ChannelsProvidersResponse;
export type Connectable = Connectables['items'][number];

export function connectsByChat(
  { connectPaths }: Pick<Connectables, 'connectPaths'>,
  provider: string,
): boolean {
  return Object.hasOwn(connectPaths, provider) && connectPaths[provider] === 'chat';
}

export function channelsKey(workspaceId: string) {
  return ['channels', workspaceId] as const;
}

// A channel whose data was deleted has no name left, so it goes by the name of its network.
function named(channel: Channel): Channel {
  if (channel.displayName !== '') return channel;
  return { ...channel, displayName: providerUi(channel.provider).name() };
}

export function channelsQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: channelsKey(workspaceId),
    queryFn: async () =>
      (await channelsList({ client, path: { workspaceId } })).data.items.map(named),
  });
}

export function connectableQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: connectableKey(workspaceId),
    queryFn: async () => (await channelsProviders({ client, path: { workspaceId } })).data,
    staleTime: 60_000,
  });
}

export interface DayRange {
  readonly from: string;
  readonly to: string;
}

const DAY_MS = 86_400_000;
const CHANGE_DAYS = 30;

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function channelMetricsQuery(client: Client, workspaceId: string, channelId: string) {
  const today = Date.now();
  const query: DayRange = { from: utcDay(today - (CHANGE_DAYS - 1) * DAY_MS), to: utcDay(today) };
  return queryOptions({
    queryKey: ['channel-metrics', workspaceId, channelId, query.from, query.to],
    queryFn: async () =>
      (await analyticsChannelMetrics({ client, path: { workspaceId, channelId }, query })).data,
  });
}
