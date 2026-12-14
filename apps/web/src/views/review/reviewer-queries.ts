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
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { detailCodes, errorCode } from '../../base/api/errors.ts';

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

export function openQuery(client: Client, token: string) {
  return queryOptions({
    queryKey: [...REVIEW_KEY, 'open', token],
    queryFn: async () => {
      await reviewOpen({ client, body: { token } });
      return true;
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    retry: false,
    meta: { authAttempt: true },
  });
}

export function sessionQuery(client: Client) {
  return queryOptions({
    queryKey: SESSION_KEY,
    queryFn: async () => (await reviewSession({ client })).data,
    meta: { authAttempt: true },
  });
}

export function postsQuery(client: Client) {
  return queryOptions({
    queryKey: POSTS_KEY,
    queryFn: async () => (await reviewPosts({ client })).data.items,
    refetchInterval: MEDIA_REFRESH_MS,
    staleTime: 60_000,
    meta: { authAttempt: true },
  });
}

export async function commentsPage(
  client: Client,
  postId: string,
  cursor: string | null,
): Promise<ReviewCommentsResponse> {
  const query = cursor === null ? {} : { cursor };
  return (await reviewComments({ client, path: { postId }, query })).data;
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
