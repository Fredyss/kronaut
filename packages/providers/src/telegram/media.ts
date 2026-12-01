import type { MediaRef, PublishContext, PublishItem } from '@kronaut/core';
import { permanent } from '../_kit/meta-graph.ts';
import type { FilePart } from '../_kit/multipart.ts';
import type { BotCall } from './api.ts';
import {
  ALBUM_MAX_ITEMS,
  PHOTO_MAX_BYTES,
  PHOTO_MAX_SIDES,
  PHOTO_MIMES,
  REQUEST_MAX_BYTES,
  VIDEO_MAX_BYTES,
  VIDEO_MIME,
} from './manifest.ts';

const PHOTO_MAX_RATIO = 20;

const EXTENSIONS: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'video/mp4': 'mp4',
};

type Kind = 'photo' | 'video';

const partName = (index: number) => `file${index}`;

function kindOf(ref: MediaRef): Kind {
  if ((PHOTO_MIMES as readonly string[]).includes(ref.mime)) return 'photo';
  if (ref.mime === VIDEO_MIME) return 'video';
  throw permanent('media_type_unsupported');
}

function checkPhoto({ bytes, width, height }: MediaRef): void {
  if (bytes > PHOTO_MAX_BYTES) throw permanent('file_too_large');
  if (width === undefined || height === undefined) return;
  if (width + height > PHOTO_MAX_SIDES) throw permanent('image_too_large');
  if (Math.max(width, height) > PHOTO_MAX_RATIO * Math.min(width, height))
    throw permanent('aspect_out_of_range');
}

export function checkMedia(media: readonly MediaRef[]): void {
  if (media.length === 0) throw permanent('media_missing');
  if (media.length > ALBUM_MAX_ITEMS) throw permanent('too_many_media');
  let total = 0;
  for (const ref of media) {
    if (kindOf(ref) === 'photo') checkPhoto(ref);
    else if (ref.bytes > VIDEO_MAX_BYTES) throw permanent('file_too_large');
    total += ref.bytes;
  }
  if (total > REQUEST_MAX_BYTES) throw permanent('too_large');
}

export interface MediaTarget {
  readonly token: string;
  readonly chatId: string;
}

async function filesOf(ctx: PublishContext, media: readonly MediaRef[]): Promise<FilePart[]> {
  const files: FilePart[] = [];
  for (const [index, ref] of media.entries()) {
    const bytes = await ctx.media.read(ref.id);
    const filename = `${index + 1}.${EXTENSIONS[ref.mime] ?? 'bin'}`;
    files.push({ name: partName(index), filename, mime: ref.mime, bytes });
  }
  return files;
}

export async function mediaCall(
  ctx: PublishContext,
  { token, chatId }: MediaTarget,
  item: PublishItem,
): Promise<BotCall> {
  const files = await filesOf(ctx, item.media);
  const caption = item.text.trim() === '' ? {} : { caption: item.text };
  const base = { token, effect: 'public', files } as const;
  const params = { chat_id: chatId, disable_notification: false };
  const [first, ...rest] = item.media;
  const [file] = files;
  if (first !== undefined && file !== undefined && rest.length === 0) {
    const kind = kindOf(first);
    const method = kind === 'photo' ? 'sendPhoto' : 'sendVideo';
    return { ...base, method, files: [{ ...file, name: kind }], params: { ...params, ...caption } };
  }
  const media = item.media.map((ref, index) => ({
    type: kindOf(ref),
    media: `attach://${partName(index)}`,
    ...(index === 0 ? caption : {}),
  }));
  return { ...base, method: 'sendMediaGroup', params: { ...params, media } };
}
