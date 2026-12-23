import { isDeepStrictEqual } from 'node:util';
import type { PostDto } from '../read/dto.ts';

type EditableParts = Pick<PostDto, 'title' | 'items' | 'variants' | 'destinations'>;

// An edit brings a canceled destination back to draft, even when nothing else in it changes.
function channelsOf({ destinations }: EditableParts) {
  return destinations.map((d) => ({
    accountId: d.accountId,
    publishType: d.publishType,
    deliveryMode: d.deliveryMode,
    settings: d.settings,
    skipSignature: d.skipSignature,
    sourceGroupId: d.sourceGroupId,
    canceled: d.state === 'canceled',
  }));
}

function variantsOf({ variants, destinations }: EditableParts) {
  const placed = destinations
    .filter((d) => d.variant !== null)
    .map(({ accountId, publishType, variant }) => ({ accountId, publishType, variant }));
  return { variants, placed };
}

const PARTS = {
  title: (post: EditableParts) => post.title,
  items: (post: EditableParts) => post.items,
  variants: variantsOf,
  destinations: channelsOf,
};

export type PostPart = keyof typeof PARTS;

// The composer sends every part on each save, so what changed is read from the post, not the request.
export function changedParts(before: EditableParts, after: EditableParts): PostPart[] {
  return (Object.keys(PARTS) as PostPart[]).filter(
    (part) => !isDeepStrictEqual(PARTS[part](before), PARTS[part](after)),
  );
}
