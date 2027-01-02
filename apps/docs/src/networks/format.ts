import type { ImageLimits, MediaLimits, Ratio, TextLimit, VideoLimits } from '@kronaut/core';

const UNITS: Readonly<Record<TextLimit['counting'], string>> = {
  'x-weighted': 'characters, counted the way X does (a link counts as 23)',
  mastodon: 'characters (a link counts as 23)',
  threads: 'characters',
  graphemes: 'characters',
  utf16: 'characters',
  'utf8-bytes': 'bytes',
};
const UPLOADABLE: Readonly<Record<string, string>> = {
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
};
export const NUMBER = new Intl.NumberFormat('en');
const UPLOAD_IMAGE_BYTES = 8 * 1024 * 1024;
const UPLOAD_VIDEO_BYTES = 300_000_000;
const UPLOAD_VIDEO_MS = 900_000;
const MIB = 1024 * 1024;

function list(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;
}

function formats(mimes: readonly string[]): string {
  return list(mimes.flatMap((mime) => UPLOADABLE[mime] ?? []));
}

function size(bytes: number): string {
  return bytes % MIB === 0
    ? `${bytes / MIB} MiB`
    : `${NUMBER.format(Math.floor(bytes / 100_000) / 10)} MB`;
}

export function duration(ms: number): string {
  return ms % 60_000 === 0 && ms > 0 ? `${ms / 60_000} min` : `${ms / 1000} s`;
}

function ratio({ width, height }: Ratio): string {
  return height === 100 && width > 100 ? `${width / 100}:1` : `${width}:${height}`;
}

function aspect(limits: ImageLimits | VideoLimits): string {
  const { minAspect: min, maxAspect: max } = limits;
  if (min === undefined || max === undefined) return '';
  return ratio(min) === ratio(max)
    ? `, shape ${ratio(min)}`
    : `, shape between ${ratio(min)} and ${ratio(max)}`;
}

function sides({ maxWidthPlusHeight: most }: ImageLimits): string {
  return most === undefined ? '' : `, width and height up to ${NUMBER.format(most)} px together`;
}

function leastSize({ minWidth, minHeight }: VideoLimits): string {
  return minWidth === undefined || minHeight === undefined
    ? ''
    : `, at least ${minWidth} × ${minHeight} px`;
}

export function textLimit(limits: readonly TextLimit[]): string {
  return limits
    .map(({ counting, max }) => `${NUMBER.format(max)} ${UNITS[counting]}`)
    .join(' and ');
}

function count(min: number, max: number, noun: string): string {
  if (min === max) return `${max} ${noun}${max === 1 ? '' : 's'}`;
  return min === 0 ? `Up to ${max} ${noun}s` : `${min} to ${max} ${noun}s`;
}

export function imageLimit(media: MediaLimits): string | null {
  const { image } = media;
  if (image === undefined) return null;
  const each = Math.min(image.maxBytes, UPLOAD_IMAGE_BYTES);
  const total = media.maxTotalBytes === undefined ? '' : `, ${size(media.maxTotalBytes)} together`;
  return `${count(media.minCount, media.maxCount, 'image')}: ${formats(image.mimes)}, up to ${size(each)}${media.maxCount === 1 ? '' : ' each'}${total}${aspect(image)}${sides(image)}`;
}

export function videoLimit(media: MediaLimits): string | null {
  const { video } = media;
  if (video === undefined) return null;
  const bytes = Math.min(video.maxBytes, UPLOAD_VIDEO_BYTES);
  const longest = Math.min(video.maxDurationMs, UPLOAD_VIDEO_MS);
  const length =
    video.minDurationMs < 100
      ? `up to ${duration(longest)}`
      : `${duration(video.minDurationMs)} to ${duration(longest)}`;
  const rate = video.maxFrameRate === undefined ? '' : `, up to ${video.maxFrameRate} fps`;
  return `One video, up to ${size(bytes)}, ${length}${aspect(video)}${leastSize(video)}${rate}`;
}
