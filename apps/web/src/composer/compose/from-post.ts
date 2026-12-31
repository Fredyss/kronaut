import type { Channel } from '../../records/channels/queries.ts';
import { usable } from '../../records/media/original.ts';
import { toDoc } from '../../records/posts/doc.ts';
import type { MediaAsset } from '../../records/posts/post-media.ts';
import type { Destination, Post } from '../../records/posts/queries.ts';
import type { Content, Contents, Cover, PickedImage } from './content/contents.ts';
import {
  type ChannelRefusal,
  type ContentRefusal,
  channelProblem,
  contentProblem,
  isKnown,
  type KnownAsset,
  repeatsChannel,
} from './content/problem.ts';
import { readyVideo, type VideoEntry, type VideoRegistry } from './media/use-video.ts';
import { upcoming, type WhenStart } from './when/when.ts';

export type Refusal = ContentRefusal | ChannelRefusal;

export interface OpenedForm {
  readonly contents: Contents;
  readonly selected: ReadonlySet<string>;
  readonly canceled: readonly string[];
  readonly stored: ReadonlySet<string>;
  readonly byHand: ReadonlySet<string>;
  readonly skipSignature: ReadonlySet<string>;
  readonly settings: ReadonlyMap<string, Destination['settings']>;
  readonly videos: VideoRegistry;
  readonly when: WhenStart;
}

export type FromPost =
  | { readonly ok: true; readonly form: OpenedForm }
  | { readonly ok: false; readonly reason: Refusal };

type Item = Post['items'][number];
type Media = Item['media'][number];
type Assets = ReadonlyMap<string, MediaAsset>;

function toImage(
  { mediaId, altText }: Pick<Media, 'mediaId' | 'altText'>,
  asset: KnownAsset,
): PickedImage {
  return {
    id: mediaId,
    file: null,
    facts: { size: asset.bytes, type: asset.mime },
    thumb: asset.previewUrl,
    altText: altText ?? '',
    aiGenerated: asset.aiGenerated,
    damaged: asset.original === 'damaged',
  };
}

export function libraryImage(asset: Omit<MediaAsset, 'playUrl'>): PickedImage | null {
  if (asset.kind !== 'image' || !usable(asset.original) || !isKnown(asset)) return null;
  return toImage({ mediaId: asset.id, altText: asset.altText }, asset);
}

function toCover(cover: Media['cover'], assets: Assets): Cover | null {
  const asset = cover ? assets.get(cover.mediaId) : undefined;
  if (!isKnown(asset)) return null;
  return { kind: 'image', image: toImage({ mediaId: asset.id, altText: null }, asset) };
}

function toLaterPart({ doc, delayMinutes }: Item) {
  return { doc: toDoc(doc), delayMinutes: delayMinutes ?? null };
}

function toContent(items: readonly Item[], assets: Assets): Content | Refusal {
  const [main] = items;
  const problem = contentProblem(items, assets);
  if (problem !== null || main === undefined) return problem ?? 'item_order';
  const known = main.media.flatMap((media) => {
    const asset = assets.get(media.mediaId);
    return isKnown(asset) ? [{ media, asset }] : [];
  });
  const video = known.find(({ asset }) => asset.kind === 'video');
  const comment = items.find((item) => item.role === 'comment');
  return {
    doc: toDoc(main.doc),
    images: video === undefined ? known.map(({ media, asset }) => toImage(media, asset)) : [],
    video:
      video === undefined
        ? null
        : {
            id: video.media.mediaId,
            altText: video.media.altText ?? '',
            cover: toCover(video.media.cover, assets),
          },
    replies: items
      .filter((item) => item.role === 'thread')
      .map((item) => ({ id: crypto.randomUUID(), ...toLaterPart(item) })),
    comment: comment === undefined ? null : toLaterPart(comment),
  };
}

function toContents(post: Post, assets: Assets): Contents | Refusal {
  const base = toContent(post.items, assets);
  if (typeof base === 'string') return base;
  const customized = new Map<string, Content>();
  for (const { accountId, variant } of post.destinations) {
    if (variant === null) continue;
    const content = toContent(post.variants[variant]?.items ?? [], assets);
    if (typeof content === 'string') return content;
    customized.set(accountId, content);
  }
  return { base, customized };
}

function sentDestinations({ destinations }: Post) {
  const active = destinations.filter((destination) => destination.state !== 'canceled');
  return active.length > 0 ? active : destinations;
}

function destinationProblem(
  post: Post,
  channels: readonly Channel[],
  assets: Assets,
): Refusal | null {
  if (repeatsChannel(post)) return 'channel_twice';
  const problems = sentDestinations(post).map((d) => channelProblem(post, d, channels, assets));
  return problems.find((problem) => problem !== null) ?? null;
}

function toVideos(assets: Assets, contents: Contents): VideoRegistry {
  const entries = new Map<string, VideoEntry>();
  for (const { video } of [contents.base, ...contents.customized.values()]) {
    const asset = video === null ? undefined : assets.get(video.id);
    if (asset === undefined) continue;
    entries.set(asset.id, {
      file: null,
      url: null,
      aiGenerated: asset.aiGenerated,
      aiFailed: false,
      ...readyVideo(asset),
      replaces: null,
    });
  }
  return entries;
}

function startWhen(post: Post): WhenStart {
  const { scheduleMode, scheduleLocal, scheduleTz, destinations } = post;
  if (!destinations.some((destination) => destination.state === 'scheduled')) {
    return { mode: 'draft' };
  }
  if (scheduleMode === 'asap') return { mode: 'asap' };
  if (scheduleMode === 'local_per_destination') return { mode: 'queue' };
  if (scheduleMode !== 'instant' || scheduleLocal === null || scheduleTz === null) {
    return { mode: 'draft' };
  }
  if (upcoming(scheduleLocal, scheduleTz) === null) return { mode: 'draft' };
  return { mode: 'instant', at: scheduleLocal, tz: scheduleTz };
}

export function fromPost(post: Post, assets: Assets, channels: readonly Channel[]): FromPost {
  const contents = toContents(post, assets);
  if (typeof contents === 'string') return { ok: false, reason: contents };
  const problem = destinationProblem(post, channels, assets);
  if (problem !== null) return { ok: false, reason: problem };
  const accounts = post.destinations.map((destination) => destination.accountId);
  const sent = new Set(sentDestinations(post).map((destination) => destination.accountId));
  const form = {
    contents,
    selected: sent,
    canceled: accounts.filter((accountId) => !sent.has(accountId)),
    stored: new Set(accounts),
    byHand: new Set(
      post.destinations.filter((d) => d.deliveryMode === 'reminder').map((d) => d.accountId),
    ),
    skipSignature: new Set(
      post.destinations.filter((d) => d.skipSignature).map((d) => d.accountId),
    ),
    settings: new Map(post.destinations.map((d) => [d.accountId, d.settings])),
    videos: toVideos(assets, contents),
    when: startWhen(post),
  };
  return { ok: true, form };
}
