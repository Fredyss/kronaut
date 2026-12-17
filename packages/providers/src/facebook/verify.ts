import { isProviderFailure, type PublishContext, type VerifyOutcome } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { hasComment } from '../_kit/items.ts';
import { graphInstant } from '../_kit/meta-recover.ts';
import { decideRecentMatch } from '../_kit/recent-match.ts';
import { graphCall } from './graph.ts';
import { facebookManifest } from './manifest.ts';
import { postId, postUrl } from './publish.ts';
import { type Input, pageOf, publishState, readUrl } from './publish-input.ts';
import { verifyReel } from './reel.ts';

const CLOCK_SKEW = Temporal.Duration.from({ minutes: 2 });
const WINDOW = Temporal.Duration.from({ milliseconds: facebookManifest.verify.windowMs });
const FIELDS = 'id,message,created_time,permalink_url';
const LIMIT = 25;

const posts = z.looseObject({
  data: z.array(
    z.looseObject({
      id: postId,
      message: z.string().nullish(),
      created_time: z.union([z.string(), z.number()]).nullish(),
      permalink_url: z.string().nullish(),
    }),
  ),
  paging: z.looseObject({ next: z.string().nullish() }).nullish(),
});
type Listing = z.infer<typeof posts>;
type Post = Listing['data'][number];

function comparable(text: string | null | undefined): string {
  return (text ?? '').normalize('NFC').trim();
}

function createdAt(value: Post['created_time']): Temporal.Instant | undefined {
  if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) {
    const seconds = Number(value);
    return Number.isSafeInteger(seconds)
      ? Temporal.Instant.fromEpochMilliseconds(seconds * 1000)
      : undefined;
  }
  return typeof value === 'string' ? graphInstant(value) : undefined;
}

// The listing order is undocumented ("ranked"), so only a listing that ended proves no post was missed.
function decide(
  ctx: PublishContext,
  { data, paging }: Listing,
  text: string,
  sentAt: Temporal.Instant,
): VerifyOutcome {
  return decideRecentMatch(data, {
    sentAt,
    clockSkew: CLOCK_SKEW,
    createdAt: (post) => createdAt(post.created_time),
    matches: (post) => comparable(post.message) === text,
    found: (post) => ({
      kind: 'found',
      remoteId: post.id,
      url: postUrl(post.id, post.permalink_url),
    }),
    absence: {
      now: ctx.now(),
      absentAfter: WINDOW,
      listingEnded: data.length < LIMIT && !paging?.next,
      newestFirst: false,
    },
  });
}

export async function verifyPost(ctx: PublishContext, input: Input): Promise<VerifyOutcome> {
  if (hasComment(input)) return { kind: 'inconclusive' };
  if (input.postType === 'reel') return verifyReel(ctx, input);
  const sentAt = publishState.safeParse(input.state).data?.sentAt;
  const item = input.items.find((candidate) => candidate.role === 'main');
  if (sentAt === undefined || item === undefined) return { kind: 'inconclusive' };
  try {
    const page = pageOf(input);
    const limit = String(LIMIT);
    const url = readUrl(page, `${page.id}/published_posts`, { fields: FIELDS, limit });
    const listing = await graphCall(ctx, 'none', { url }, posts);
    return decide(ctx, listing, comparable(item.text), Temporal.Instant.from(sentAt));
  } catch (error) {
    if (isProviderFailure(error)) return { kind: 'inconclusive' };
    throw error;
  }
}
