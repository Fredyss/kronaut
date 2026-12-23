import { useState } from 'react';
import { docText, isBlank } from '../../../../records/posts/doc.ts';
import { type Content, type Contents, effective } from '../contents.ts';

function fingerprint({ doc, images, video, replies, comment }: Content): string {
  return JSON.stringify([
    docText(doc),
    images.map(({ id, altText }) => [id, altText]),
    video === null ? null : [video.id, video.altText],
    replies.filter(({ doc: reply }) => !isBlank(reply)).map((reply) => docText(reply.doc)),
    comment === null || isBlank(comment.doc) ? null : docText(comment.doc),
  ]);
}

type SeenBases = ReadonlyMap<string, Content>;

function isBehind(contents: Contents, channelId: string, seen: Content): boolean {
  if (!contents.customized.has(channelId)) return false;
  const base = fingerprint(contents.base);
  return base !== fingerprint(seen) && base !== fingerprint(effective(contents, channelId));
}

export function useSeenBases(contents: Contents) {
  const [start] = useState(contents.base);
  const [seen, setSeen] = useState<SeenBases>(new Map());
  return {
    see: (channelId: string) =>
      setSeen((current) =>
        current.get(channelId) === contents.base
          ? current
          : new Map(current).set(channelId, contents.base),
      ),
    behind: (channelId: string) => isBehind(contents, channelId, seen.get(channelId) ?? start),
  };
}
