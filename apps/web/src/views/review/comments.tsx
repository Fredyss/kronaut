import { reviewComment } from '@kronaut/sdk';
import { Button, Label, Textarea } from '@kronaut/ui';
import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { type FormEvent, useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../i18n/review.ts';
import { clearSent, keptKey, useDraft } from './drafts.ts';
import { Retryable } from './retryable.tsx';
import {
  commentsKey,
  commentsQuery,
  type ReviewComment,
  reasonOf,
  refreshPosts,
  refreshReview,
} from './reviewer-queries.ts';

function CommentRow({ comment }: { readonly comment: ReviewComment }) {
  const format = useFormat(null);
  return (
    <li className="flex flex-col gap-1 rounded-md bg-muted p-2 text-sm">
      <p className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground text-xs">
        <span className="wrap-break-word min-w-0 font-medium text-foreground">
          {comment.author.name ?? m.review_comment_team()}
        </span>
        <time dateTime={comment.createdAt}>{format(comment.createdAt)}</time>
        {comment.verified === true ? <span>{m.review_comment_verified()}</span> : null}
      </p>
      <p className="whitespace-pre-wrap break-words">{comment.body}</p>
    </li>
  );
}

function sendProblem(error: unknown): string {
  const status = errorStatus(error);
  if (errorCode(error) === 'rate_limited') return m.review_comment_too_many();
  if (status === 404) return m.review_comment_missing();
  if (status === 422) return m.review_comment_parent_gone();
  if (status !== 403) return m.review_comment_failed();
  return reasonOf(error) === 'not_in_review_set'
    ? m.review_comment_not_in_set()
    : m.review_comment_not_allowed();
}

function CommentForm({ postId }: { readonly postId: string }) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const fieldId = useId();
  const key = keptKey('comment', postId);
  const [draft, setDraft] = useDraft(key);
  // The form can be rebuilt while its comment is on its way, so the state of the last one isn't kept in the form.
  const last = useMutationState({ filters: { mutationKey: [key] } }).at(-1);
  const isSending = last?.status === 'pending';
  const send = useMutation({
    mutationKey: [key],
    mutationFn: (body: string) => reviewComment({ client, path: { postId }, body: { body } }),
    meta: { authAttempt: true },
    onMutate: () => key,
    onSuccess: (_sent, body, sentKey) => {
      clearSent(sentKey, body);
      return queryClient.invalidateQueries({ queryKey: commentsKey(postId) });
    },
    onError: (error) => {
      if (errorStatus(error) === 401) void refreshReview(queryClient);
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = draft.trim();
    if (body !== '') send.mutate(body);
  };
  const problem = last?.status === 'error' ? sendProblem(last.error) : null;
  return (
    <form className="flex flex-col gap-2" onSubmit={submit}>
      <Label htmlFor={fieldId}>{m.review_comment_label()}</Label>
      <Textarea
        id={fieldId}
        name="body"
        rows={3}
        maxLength={5000}
        required
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      {problem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <Button type="submit" size="sm" disabled={isSending} className="self-start">
        {isSending ? m.review_comment_sending() : m.review_comment_submit()}
      </Button>
    </form>
  );
}

interface CommentsProps {
  readonly postId: string;
  readonly canComment: boolean;
}

export function Comments({ postId, canComment }: CommentsProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const comments = useInfiniteQuery(commentsQuery(client, postId));
  const items = comments.data?.pages.flatMap((page) => page.items) ?? [];
  // The post can have left the link, and then its comments can't be read: the posts tell.
  const retry = () => {
    void comments.refetch();
    void refreshPosts(queryClient);
  };
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-medium text-sm">{m.review_comments_title()}</h3>
      {comments.isError ? <Retryable text={m.review_comments_failed()} onRetry={retry} /> : null}
      {comments.isSuccess && items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{m.review_comments_empty()}</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {items.map((comment) => (
          <CommentRow key={comment.id} comment={comment} />
        ))}
      </ul>
      {comments.hasNextPage ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={comments.isFetchingNextPage}
          onClick={() => void comments.fetchNextPage()}
          className="self-start"
        >
          {m.review_comments_more()}
        </Button>
      ) : null}
      {canComment ? <CommentForm postId={postId} /> : null}
    </section>
  );
}
