import type { Channel } from '../../records/channels/queries.ts';

export function channelNames(channels: readonly Channel[]): ReadonlyMap<string, string> {
  return new Map(
    channels.map(({ id, displayName, provider, handle }) => {
      const twin = channels.some(
        (other) =>
          other.id !== id && other.displayName === displayName && other.provider === provider,
      );
      return [id, twin && handle !== null ? `${displayName} (${handle})` : displayName];
    }),
  );
}
