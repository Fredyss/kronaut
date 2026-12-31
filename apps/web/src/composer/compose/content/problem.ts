import type { Channel } from '../../../records/channels/queries.ts';
import type { MediaAsset } from '../../../records/posts/post-media.ts';
import type { Destination, Post } from '../../../records/posts/queries.ts';
import { choiceFor, type MediaFacts } from './choice.ts';
import { isPlainDoc } from './plain-doc.ts';

export type ContentRefusal =
  | 'reply_media'
  | 'mixed_media'
  | 'many_videos'
  | 'repeated_media'
  | 'media_unavailable'
  | 'item_order'
  | 'rich_content';

export type ChannelRefusal = 'channel_unavailable' | 'channel_twice' | 'publish_type';

type Item = Post['items'][number];
type Assets = ReadonlyMap<string, MediaAsset>;
type FileFacts = Pick<MediaAsset, 'bytes' | 'mime' | 'kind' | 'state'>;
type Known = { readonly bytes: number; readonly mime: string };
export type KnownAsset = Omit<MediaAsset, 'playUrl'> & Known;

export function isKnown<T extends FileFacts>(asset: T | undefined): asset is T & Known {
  if (asset === undefined || asset.bytes === null || asset.mime === null) return false;
  return asset.kind === 'image' || asset.state === 'ready';
}

function itemsProblem([first, ...rest]: readonly Item[]): ContentRefusal | null {
  if (first?.role !== 'main') return 'item_order';
  if (![first, ...rest].every((item) => isPlainDoc(item.doc))) return 'rich_content';
  const last = rest.length - 1;
  const misplaced = rest.some(
    (item, index) => item.role === 'main' || (item.role === 'comment' && index !== last),
  );
  if (misplaced) return 'item_order';
  return rest.some((item) => item.media.length > 0) ? 'reply_media' : null;
}

function mediaProblem(media: Item['media'], assets: Assets): ContentRefusal | null {
  const ids = media.map((entry) => entry.mediaId);
  if (new Set(ids).size !== ids.length) return 'repeated_media';
  const found = ids.map((id) => assets.get(id));
  if (!found.every(isKnown)) return 'media_unavailable';
  const covers = media.flatMap(({ cover }) => (cover ? [assets.get(cover.mediaId)] : []));
  if (!covers.every(isKnown)) return 'media_unavailable';
  const videos = found.filter((asset) => asset.kind === 'video').length;
  if (videos > 1) return 'many_videos';
  return videos === 1 && found.length > 1 ? 'mixed_media' : null;
}

// Why the composer can't open these parts, or null when it can.
export function contentProblem(items: readonly Item[], assets: Assets): ContentRefusal | null {
  return itemsProblem(items) ?? mediaProblem(items[0]?.media ?? [], assets);
}

export function repeatsChannel({ destinations }: Post): boolean {
  return new Set(destinations.map(({ accountId }) => accountId)).size !== destinations.length;
}

function factsOf(media: Item['media'], assets: Assets): MediaFacts {
  const known = media.map(({ mediaId }) => assets.get(mediaId)).filter(isKnown);
  return {
    images: known
      .filter((asset) => asset.kind === 'image')
      .map(({ bytes, mime }) => ({ size: bytes, type: mime })),
    video: known.some((asset) => asset.kind === 'video'),
  };
}

// Why the composer can't open the post for this channel, or null when it can. Without assets it leaves out what
// depends on the media.
export function channelProblem(
  post: Post,
  { accountId, publishType, variant }: Destination,
  channels: readonly Channel[],
  assets: Assets | null,
): ChannelRefusal | null {
  const channel = channels.find((candidate) => candidate.id === accountId);
  if (channel?.status !== 'active') return 'channel_unavailable';
  if (assets === null) return null;
  const [main] = variant === null ? post.items : (post.variants[variant]?.items ?? []);
  const choice = choiceFor(channel, factsOf(main?.media ?? [], assets));
  if (choice.kind !== 'ok') return 'channel_unavailable';
  return choice.publishType === publishType ? null : 'publish_type';
}
