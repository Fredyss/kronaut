import { Button, Label, Textarea } from '@kronaut/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { type FormEvent, useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorDetails, errorStatus } from '../../base/api/errors.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../i18n/post.ts';
import { canComment } from '../../records/posts/permissions.ts';
import {
  commentsQuery,
  flatten,
  type PostComment,
  threads,
  useAddComment,
} from './comment-queries.ts';

function authorName(author: PostComment['author']): string {
  switch (author.kind) {
    case 'member':
      return author.name ?? m.comments_author_member();
    case 'key':
      return author.name ?? m.comments_author_key();
    case 'reviewer':
      return author.name === null
        ? m.comments_author_reviewer_unnamed()
        : m.comments_author_reviewer({ name: author.name });
  }
}

function CommentBody({ comment }: { readonly comment: PostComment }) {
  const format = useFormat(null);
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground text-xs">
        <span className="wrap-break-word min-w-0 font-medium text-foreground">
          {authorName(comment.author)}
        </span>
        <time dateTime={comment.createdAt}>{format(comment.createdAt)}</time>
        {comment.verified === true ? <span>{m.comments_verified()}</span> : null}
      </p>
      <p className="whitespace-pre-wrap break-words text-sm">{comment.body}</p>
    </>
  );
}

function notSentText(error: unknown): string {
  const status = errorStatus(error);
  if (status === 422 && errorDetails(error).some((detail) => detail.path === 'body.parentId')) {
    return m.comments_parent_gone();
  }
  if (status === 403) return m.comments_forbidden();
  if (status === 404) return m.comments_post_gone();
  return m.comments_not_sent();
}

interface FormProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly parentId?: string;
  onDone?(): void;
}

function CommentForm({ workspaceId, postId, parentId, onDone }: FormProps) {
  const fieldId = useId();
  const add = useAddComment(workspaceId, postId);
  const reply = parentId !== undefined;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get('body') ?? '').trim();
    if (body === '') return;
    add.mutate(
      { body, ...(parentId === undefined ? {} : { parentId }) },
      {
        onSuccess: () => {
          form.reset();
          onDone?.();
        },
      },
    );
  };
  return (
    <form className="flex flex-col gap-2" onSubmit={submit}>
      <Label htmlFor={fieldId}>{reply ? m.comments_reply_label() : m.comments_label()}</Label>
      <Textarea id={fieldId} name="body" rows={reply ? 2 : 3} maxLength={5000} required />
      {add.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {notSentText(add.error)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={add.isPending}>
          {add.isPending
            ? m.comments_sending()
            : reply
              ? m.comments_reply_submit()
              : m.comments_submit()}
        </Button>
        {onDone === undefined ? null : (
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            {m.comments_reply_cancel()}
          </Button>
        )}
      </div>
    </form>
  );
}

interface ReplyProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly parentId: string;
}

function ReplyControl({ workspaceId, postId, parentId }: ReplyProps) {
  const [replying, setReplying] = useState(false);
  if (!replying) {
    return (
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="self-start"
        onClick={() => setReplying(true)}
      >
        {m.comments_reply()}
      </Button>
    );
  }
  return (
    <CommentForm
      workspaceId={workspaceId}
      postId={postId}
      parentId={parentId}
      onDone={() => setReplying(false)}
    />
  );
}

interface ThreadProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly root: PostComment;
  readonly replies: readonly PostComment[];
  readonly writable: boolean;
}

function ThreadItem({ workspaceId, postId, root, replies, writable }: ThreadProps) {
  const reply = (comment: PostComment) =>
    writable ? (
      <ReplyControl workspaceId={workspaceId} postId={postId} parentId={comment.id} />
    ) : null;
  return (
    <li className="flex flex-col gap-2 rounded-md bg-muted p-3">
      <CommentBody comment={root} />
      {reply(root)}
      {replies.length === 0 ? null : (
        <ul className="flex flex-col gap-2 border-l-2 pl-3">
          {replies.map((item) => (
            <li key={item.id} className="flex flex-col gap-1">
              <CommentBody comment={item} />
              {reply(item)}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

interface PostCommentsProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly role: string;
}

export function PostComments({ workspaceId, postId, role }: PostCommentsProps) {
  const client = useApiClient();
  const comments = useInfiniteQuery(commentsQuery(client, workspaceId, postId));
  const items = threads(flatten(comments.data?.pages ?? []));
  const writable = canComment(role);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium text-lg">{m.comments_title()}</h2>
      {comments.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {m.comments_failed()}
        </p>
      ) : null}
      {comments.isSuccess && items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{m.comments_empty()}</p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {items.map((thread) => (
          <ThreadItem
            key={thread.root.id}
            workspaceId={workspaceId}
            postId={postId}
            root={thread.root}
            replies={thread.replies}
            writable={writable}
          />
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
          {m.comments_more()}
        </Button>
      ) : null}
      {writable ? <CommentForm workspaceId={workspaceId} postId={postId} /> : null}
    </section>
  );
}
