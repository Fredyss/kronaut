import { useState } from 'react';
import type { Channel } from '../../../../records/channels/queries.ts';
import { docText, isBlank } from '../../../../records/posts/doc.ts';
import { type Content, type Contents, type Cover, effective } from '../contents.ts';
import { itemDocs, type PostTypeRules, takesItem } from '../items.ts';

function coverKey(cover: Cover | null | undefined) {
  if (cover == null) return null;
  return cover.kind === 'image' ? cover.image.id : cover.atMs;
}

function fingerprint(content: Content, postTypes: readonly PostTypeRules[]): string {
  const { doc, images, video } = content;
  const items = itemDocs(content)
    .filter(({ item }) => postTypes.some((postType) => takesItem(postType, item)))
    .filter((entry) => !isBlank(entry.doc))
    .map((entry) => [entry.item.kind, docText(entry.doc), entry.delayMinutes]);
  return JSON.stringify([
    docText(doc),
    images.map(({ id, altText }) => [id, altText]),
    video === null ? null : [video.id, video.altText, coverKey(video.cover)],
    items,
  ]);
}

interface Copy {
  readonly channelId: string;
  readonly seen: Content;
  readonly postTypes: readonly PostTypeRules[];
}

export function isBehind(contents: Contents, { channelId, seen, postTypes }: Copy): boolean {
  if (!contents.customized.has(channelId)) return false;
  const base = fingerprint(contents.base, postTypes);
  return (
    base !== fingerprint(seen, postTypes) &&
    base !== fingerprint(effective(contents, channelId), postTypes)
  );
}

export function useSeenBases(contents: Contents) {
  const [start] = useState(contents.base);
  const [seen, setSeen] = useState<ReadonlyMap<string, Content>>(new Map());
  return {
    see: (channelId: string) =>
      setSeen((current) =>
        current.get(channelId) === contents.base
          ? current
          : new Map(current).set(channelId, contents.base),
      ),
    behind: (channel: Channel) =>
      isBehind(contents, {
        channelId: channel.id,
        seen: seen.get(channel.id) ?? start,
        postTypes: channel.postTypes,
      }),
  };
}
