import type { MediaLimits, PostTypeSpec, ProviderManifest } from '@kronaut/core';
import { duration, imageLimit, NUMBER, textLimit, videoLimit } from './format.ts';

const upTo = (limit: number | undefined) => (limit === undefined ? null : `Up to ${limit}`);

const POST_TYPES: Readonly<Record<string, string>> = {
  post: 'Post',
  message: 'Message',
  media: 'Message with media',
  image: 'Image',
  carousel: 'Carousel',
  reel: 'Reel',
  video: 'Video',
  pin: 'Pin',
};

function repeats({ distinctFiles, maxCount }: MediaLimits): string | null {
  return distinctFiles === true && maxCount > 1 ? 'Not in one post' : null;
}

function rows(spec: PostTypeSpec): [string, string][] {
  const { altText } = spec.media;
  const found: [string, string | null][] = [
    ['Text', textLimit(spec.text)],
    ['Links', upTo(spec.maxLinks)],
    ['Hashtags', upTo(spec.maxHashtags)],
    ['Mentions', upTo(spec.maxMentions)],
    ['Images', imageLimit(spec.media)],
    ['Video', videoLimit(spec.media)],
    ['The same file twice', repeats(spec.media)],
    ['Alt text', altText.supported ? `Up to ${NUMBER.format(altText.maxLength)} characters` : null],
    ['Replies in a thread', upTo(spec.thread?.maxItems)],
    ['First comment', spec.comment === undefined ? null : 'Yes'],
    ['"Made with AI" label', spec.media.aiLabel ? 'Sent to the network' : null],
  ];
  return found.filter((row): row is [string, string] => row[1] !== null);
}

export function limitsMarkdown(manifest: ProviderManifest): string {
  return manifest.postTypes
    .map((spec) => {
      const name = POST_TYPES[spec.id];
      if (name === undefined) throw new Error(`No name for the post type ${spec.id}.`);
      const body = rows(spec).map(([label, value]) => `| ${label} | ${value} |`);
      return [`### ${name}`, '', '| What | Limit |', '|---|---|', ...body].join('\n');
    })
    .join('\n\n');
}

function textCell(manifest: ProviderManifest): string {
  const limits = manifest.postTypes.flatMap((spec) => spec.text.slice(0, 1));
  const [longest] = limits.toSorted((a, b) => b.max - a.max);
  if (longest === undefined) return 'No';
  return `${NUMBER.format(longest.max)}${longest.counting === 'utf8-bytes' ? ' bytes' : ''}`;
}

function imagesCell(manifest: ProviderManifest): string {
  const counts = manifest.postTypes
    .filter((spec) => spec.media.image !== undefined)
    .map((spec) => spec.media.maxCount);
  return counts.length === 0 ? 'No' : `Up to ${Math.max(...counts)}`;
}

function videoCell(manifest: ProviderManifest): string {
  const lengths = manifest.postTypes.flatMap((spec) => spec.media.video?.maxDurationMs ?? []);
  return lengths.length === 0 ? 'No' : `Up to ${duration(Math.min(Math.max(...lengths), 900_000))}`;
}

export function overviewMarkdown(
  networks: readonly { readonly path: string; readonly name: string; readonly id: string }[],
  manifests: readonly ProviderManifest[],
): string {
  const lines = networks.map(({ path, name, id }) => {
    const manifest = manifests.find((candidate) => candidate.id === id);
    if (manifest === undefined) throw new Error(`Unknown network ${id}.`);
    const threads = manifest.postTypes.some((spec) => spec.thread !== undefined) ? 'Yes' : 'No';
    const numbers = manifest.capabilities.analytics ? 'Yes' : 'No';
    return `| [${name}](/${path}) | ${textCell(manifest)} | ${imagesCell(manifest)} | ${videoCell(manifest)} | ${threads} | ${numbers} |`;
  });
  return [
    '| Network | Characters | Images | Video | Threads | Results |',
    '|---|---|---|---|---|---|',
    ...lines,
  ].join('\n');
}
