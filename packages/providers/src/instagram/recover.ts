import type { PublishContext } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { idField } from '../_kit/meta-container-state.ts';
import { findRecent, graphInstant, type Recovered } from '../_kit/meta-recover.ts';
import { sentAltText } from './create-containers.ts';
import { graph } from './graph-call.ts';
import type { Input } from './publish-input.ts';

const MEDIA_FIELDS = 'id,timestamp,media_type,permalink,alt_text';

const MEDIA_TYPES: Readonly<Record<string, string>> = {
  image: 'IMAGE',
  carousel: 'CAROUSEL_ALBUM',
};

const REEL_EARLIEST = Temporal.Duration.from({ seconds: 30 });
const REEL_LATEST = Temporal.Duration.from({ seconds: 60 });

const media = z.looseObject({
  id: idField,
  timestamp: z.string().nullish(),
  media_type: z.string().nullish(),
  permalink: z.string().nullish(),
  alt_text: z.string().nullish(),
});
type Media = z.infer<typeof media>;

function query(input: Input, sentAt: string | undefined, matches: (candidate: Media) => boolean) {
  return {
    path: `${input.credentials.userId}/media`,
    fields: MEDIA_FIELDS,
    item: media,
    matches,
    sentAt,
  };
}

function isOwnReel(candidate: Media, sentAt: string): boolean {
  if (candidate.alt_text != null && candidate.alt_text !== '') return false;
  const at = candidate.timestamp == null ? undefined : graphInstant(candidate.timestamp);
  if (at === undefined) return false;
  const sent = Temporal.Instant.from(sentAt);
  return (
    Temporal.Instant.compare(at, sent.subtract(REEL_EARLIEST)) >= 0 &&
    Temporal.Instant.compare(at, sent.add(REEL_LATEST)) <= 0
  );
}

async function recoverReel(
  ctx: PublishContext,
  input: Input,
  sentAt: string,
): Promise<Recovered | undefined> {
  const videos = new Map<string, Media>();
  const found = await findRecent(
    ctx,
    graph,
    input,
    query(input, sentAt, (candidate) => {
      if (candidate.media_type !== 'VIDEO') return false;
      videos.set(candidate.id, candidate);
      return true;
    }),
  );
  const candidate = found === undefined ? undefined : videos.get(found.id);
  return candidate !== undefined && isOwnReel(candidate, sentAt) ? found : undefined;
}

export function recover(
  ctx: PublishContext,
  input: Input,
  sentAt: string | undefined,
): Promise<Recovered | undefined> {
  if (input.postType === 'reel') {
    return sentAt === undefined ? Promise.resolve(undefined) : recoverReel(ctx, input, sentAt);
  }
  const mediaType = MEDIA_TYPES[input.postType];
  const main = input.items.find((item) => item.role === 'main');
  const altText = input.postType === 'image' ? sentAltText(main?.media[0]) : undefined;
  return findRecent(
    ctx,
    graph,
    input,
    query(input, sentAt, (candidate) => {
      if (mediaType === undefined || candidate.media_type !== mediaType) return false;
      return !(mediaType === 'IMAGE' && altText !== undefined && candidate.alt_text !== altText);
    }),
  );
}
