import { networkBeside } from '../../base/providers/ui.ts';
import type { Channel } from '../../records/channels/queries.ts';

export interface ChannelName {
  readonly name: string;
  readonly network: string | null;
}

export function channelNames(channels: readonly Channel[]): ReadonlyMap<string, ChannelName> {
  return new Map(
    channels.map(({ id, displayName, provider, handle }) => {
      const twin = channels.some(
        (other) =>
          other.id !== id && other.displayName === displayName && other.provider === provider,
      );
      const name = twin && handle !== null ? `${displayName} (${handle})` : displayName;
      return [id, { name, network: networkBeside(displayName, provider) }];
    }),
  );
}
