import {
  type Client,
  type ReviewCommentsResponse,
  type ReviewPostsResponse,
  type ReviewSessionResponse,
  reviewComments,
  reviewOpen,
  reviewPosts,
  reviewSession,
} from '@kronaut/sdk';
import { infiniteQueryOptions, type QueryClient, queryOptions } from '@tanstack/react-query';
import { detailCodes, errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import type { HeldLink } from './drafts.ts';

export type ReviewSession = ReviewSessionResponse;
export type ReviewPost = ReviewPostsResponse['items'][number];
export type ReviewDestination = ReviewPost['destinations'][number];
export type ReviewItem = ReviewDestination['items'][number];
export type ReviewMedia = ReviewItem['media'][number];
export type ReviewApproval = NonNullable<ReviewPost['approval']>;
export type ReviewComment = ReviewCommentsResponse['items'][number];

const REVIEW_KEY = ['review'] as const;
const SESSION_KEY = [...REVIEW_KEY, 'session'] as const;
const POSTS_KEY = [...REVIEW_KEY, 'posts'] as const;

// Media URLs end after 10 minutes, so the posts are read again before then.
const MEDIA_REFRESH_MS = 8 * 60 * 1000;

export function commentsKey(postId: string) {
  return [...REVIEW_KEY, 'comments', postId] as const;
}

export function tokenFrom(hash: string): string | null {
  const token = hash.startsWith('#') ? hash.slice(1) : hash;
  return token === '' || token.includes('=') ? null : token;
}

// What a decision led to is kept by link already, and can arrive before the same link is open again.
function isOfSession({ queryKey }: { readonly queryKey: readonly unknown[] }): boolean {
  return queryKey[0] === REVIEW_KEY[0] && queryKey[1] !== 'open' && queryKey[1] !== 'outcome';
}

// Each link that arrives is opened, also one that this page had before: another can have taken its place since, or its
// session has ended. The signal stops a link that a newer one replaces, so its late answer can't bring its cookie back.
export function openQuery(client: Client, link: HeldLink | null) {
  return queryOptions({
    queryKey: [...REVIEW_KEY, 'open', link?.arrival ?? null],
    queryFn: async ({ client: queryClient, signal }) => {
      await reviewOpen({ client, body: { token: link?.token ?? '' }, signal });
      void queryClient.resetQueries({ predicate: isOfSession });
      return true;
    },
    enabled: link !== null,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    retry: false,
    meta: { authAttempt: true },
  });
}

// No session is an answer, not a failure: a later read that fails for another reason doesn't take it back.
async function readSession(client: Client): Promise<ReviewSession | null> {
  try {
    return (await reviewSession({ client })).data;
  } catch (error) {
    if (isUnauthenticated(error)) return null;
    throw error;
  }
}

export function sessionQuery(client: Client) {
  return queryOptions({
    queryKey: SESSION_KEY,
    queryFn: () => readSession(client),
    meta: { authAttempt: true },
  });
}

// A read can be the first to meet a link that has ended, as it also runs without a click. Then the session is asked too,
// because the page tells from it that the link is closed. Many reads can find out at once, so they share one question.
async function whileOpen<T>(queryClient: QueryClient, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (isUnauthenticated(error)) {
      void queryClient.invalidateQueries({ queryKey: SESSION_KEY }, { cancelRefetch: false });
    }
    throw error;
  }
}

export function postsQuery(client: Client) {
  return queryOptions({
    queryKey: POSTS_KEY,
    queryFn: ({ client: queryClient }) =>
      whileOpen(queryClient, async () => (await reviewPosts({ client })).data.items),
    refetchInterval: MEDIA_REFRESH_MS,
    staleTime: 60_000,
    meta: { authAttempt: true },
  });
}

export function commentsQuery(client: Client, postId: string) {
  return infiniteQueryOptions({
    queryKey: commentsKey(postId),
    queryFn: ({ client: queryClient, pageParam }) => {
      const query = pageParam === null ? {} : { cursor: pageParam };
      const read = async () => (await reviewComments({ client, path: { postId }, query })).data;
      return whileOpen(queryClient, read);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    meta: { authAttempt: true },
  });
}

export function refreshPosts(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: POSTS_KEY });
}

export function refreshReview(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: SESSION_KEY }),
    queryClient.invalidateQueries({ queryKey: POSTS_KEY }),
  ]).then(() => undefined);
}

export function reasonOf(error: unknown): string {
  const code = errorCode(error);
  return code === 'forbidden' || code === 'unprocessable' ? (detailCodes(error)[0] ?? code) : code;
}

export function canDecideNow(session: ReviewSession, now: number): boolean {
  return (
    session.canDecide &&
    !session.locked &&
    session.verifiedUntil !== null &&
    Date.parse(session.verifiedUntil) > now
  );
}
