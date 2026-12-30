import { appendSignature } from '@kronaut/compose/text';
import { providerUi } from '../../../base/providers/ui.ts';
import { type VideoCoverUse, videoCoverUse } from '../../../base/ui/video-cover.tsx';
import type { Channel } from '../../../records/channels/queries.ts';
import { toDoc } from '../../../records/posts/doc.ts';
import type { MediaAsset } from '../../../records/posts/post-media.ts';
import { shownSignature } from '../../../records/posts/post-signature.ts';
import type { Destination, Post } from '../../../records/posts/queries.ts';

export type Item = Post['items'][number];

export type Assets = ReadonlyMap<string, MediaAsset>;

export interface Version {
  readonly id: string;
  readonly provider: string | null;
  readonly name: string;
  readonly handle: string | null;
  readonly own: boolean;
  readonly items: readonly Item[];
  readonly destination: Destination | null;
  readonly preview: Channel['preview'];
  readonly coverUse: (video: MediaAsset | undefined) => VideoCoverUse;
}

export function ownItems(post: Post, { variant }: Destination): readonly Item[] | undefined {
  return variant === null ? undefined : post.variants[variant]?.items;
}

function signed(items: readonly Item[], destination: Destination, channel: Channel | undefined) {
  const signature = shownSignature(destination, channel);
  if (signature === null) return items;
  return items.map((item) =>
    item.role === 'main'
      ? { ...item, doc: { ...appendSignature(toDoc(item.doc), signature) } }
      : item,
  );
}

function coverOn(destination: Destination, channel: Channel | undefined): Version['coverUse'] {
  const postType = channel?.postTypes.find(({ id }) => id === destination.publishType);
  return (video) => videoCoverUse(postType, destination.deliveryMode === 'reminder', video);
}

export function versionsOf(post: Post, channels: ReadonlyMap<string, Channel>): readonly Version[] {
  if (post.destinations.length === 0) {
    const { items } = post;
    const none = { provider: null, name: '', handle: null, own: false, destination: null };
    return [
      {
        ...none,
        id: post.id,
        items,
        preview: 'short-feed',
        coverUse: (video) => videoCoverUse(undefined, false, video),
      },
    ];
  }
  const live = post.destinations.filter((d) => d.state !== 'canceled' || d.publishedAt !== null);
  return (live.length === 0 ? post.destinations : live).map((destination) => {
    const channel = channels.get(destination.accountId);
    const own = ownItems(post, destination);
    return {
      id: destination.id,
      provider: destination.provider,
      name: channel?.displayName ?? providerUi(destination.provider).name(),
      handle: channel?.handle ?? null,
      own: own !== undefined,
      items: signed(own ?? post.items, destination, channel),
      destination,
      preview: channel?.preview ?? 'short-feed',
      coverUse: coverOn(destination, channel),
    };
  });
}

const VERTICAL: ReadonlySet<string> = new Set(['youtube', 'pinterest']);

export function reelOf({ items, destination, preview }: Version, assets: Assets) {
  const media = items[0]?.media ?? [];
  const [only] = media;
  const asset = only === undefined || media.length > 1 ? undefined : assets.get(only.mediaId);
  if (asset === undefined || asset.kind !== 'video') return null;
  const tall = (asset.height ?? 0) > (asset.width ?? 0);
  const shown =
    preview === 'vertical-video' ||
    destination?.publishType === 'reel' ||
    (tall && VERTICAL.has(destination?.provider ?? ''));
  return shown ? asset : null;
}
