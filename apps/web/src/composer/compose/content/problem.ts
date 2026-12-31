import type { MediaAsset } from '../../../records/posts/post-media.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { isPlainDoc } from './plain-doc.ts';

export type ContentRefusal =
  | 'reply_media'
  | 'mixed_media'
  | 'many_videos'
  | 'repeated_media'
  | 'media_unavailable'
  | 'item_order'
  | 'rich_content';

export type Item = Post['items'][number];
export type Assets = ReadonlyMap<string, MediaAsset>;
export type KnownAsset = MediaAsset & { readonly bytes: number; readonly mime: string };

export function isKnown(asset: MediaAsset | undefined): asset is KnownAsset {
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
  const videos = found.filter((asset) => asset.kind === 'video').length;
  if (videos > 1) return 'many_videos';
  return videos === 1 && found.length > 1 ? 'mixed_media' : null;
}

// Why the composer can't open these parts, or null when it can.
export function contentProblem(items: readonly Item[], assets: Assets): ContentRefusal | null {
  return itemsProblem(items) ?? mediaProblem(items[0]?.media ?? [], assets);
}
