import { useState } from 'react';
import type { Channel } from '../../../../records/channels/queries.ts';
import { docText, isBlank } from '../../../../records/posts/doc.ts';
import type { MediaFacts } from '../choice.ts';
import { type Content, type Contents, effective } from '../contents.ts';
import { itemDocs, type PostTypeRules, postTypeFor, takesItem } from '../items.ts';

function fingerprint(content: Content, postType: PostTypeRules | undefined): string {
  const { doc, images, video } = content;
  const items = itemDocs(content)
    .filter(({ item }) => postType === undefined || takesItem(postType, item))
    .filter((entry) => !isBlank(entry.doc))
    .map((entry) => [entry.item.kind, docText(entry.doc)]);
  return JSON.stringify([
    docText(doc),
    images.map(({ id, altText }) => [id, altText]),
    video === null ? null : [video.id, video.altText],
    items,
  ]);
}

interface Copy {
  readonly channelId: string;
  readonly seen: Content;
  readonly postType: PostTypeRules | undefined;
}

export function isBehind(contents: Contents, { channelId, seen, postType }: Copy): boolean {
  if (!contents.customized.has(channelId)) return false;
  const base = fingerprint(contents.base, postType);
  return (
    base !== fingerprint(seen, postType) &&
    base !== fingerprint(effective(contents, channelId), postType)
  );
}

export function useSeenBases(contents: Contents, mediaFor: (channelId: string) => MediaFacts) {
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
        postType: postTypeFor(channel, mediaFor(channel.id)),
      }),
  };
}
