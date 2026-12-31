import { Button } from '@kronaut/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { useLocale } from '../../base/locale/context.ts';
import { ChannelAvatar } from '../../base/providers/icon.tsx';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m } from '../../i18n/audience.ts';
import { Comment } from './comment.tsx';
import { type AudiencePost, joined, listQuery } from './queries.ts';
import type { Rights } from './roles.ts';
import type { AudienceSearch } from './search.ts';

function Picture({ thumbnail }: Pick<NonNullable<AudiencePost['post']>, 'thumbnail'>) {
  const [broken, setBroken] = useState<string | null>(null);
  if (thumbnail === null || thumbnail.url === broken) return null;
  return (
    <img
      src={thumbnail.url}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setBroken(thumbnail.url)}
      className="size-9 shrink-0 rounded-md bg-muted object-cover"
    />
  );
}

function PostLine({ about }: { readonly about: AudiencePost }) {
  const { post, accountLabel } = about;
  return (
    <div className="flex min-w-0 items-center gap-3 text-[13px] text-muted-foreground">
      {post === null ? null : <Picture thumbnail={post.thumbnail} />}
      <div className="min-w-0">
        <p className="truncate">{accountLabel}</p>
        {post === null ? (
          <p className="truncate">{m.audience_hidden_post()}</p>
        ) : (
          <Link
            to="/posts/$postId"
            params={{ postId: post.id }}
            className="line-clamp-1 break-words underline-offset-4 hover:underline"
          >
            {post.excerpt === '' ? m.audience_untitled() : post.excerpt}
          </Link>
        )}
      </div>
    </div>
  );
}

function Empty({ filtered }: { readonly filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-24 text-center">
      <h2 className="font-semibold text-[1.375rem] tracking-tight">{m.audience_empty_title()}</h2>
      <p className="text-muted-foreground text-sm">
        {filtered ? m.audience_empty_filter() : m.audience_empty_body()}
      </p>
    </div>
  );
}

interface AudienceListProps {
  readonly workspaceId: string;
  readonly filter: AudienceSearch;
  readonly rights: Rights;
}

export function AudienceList({ workspaceId, filter, rights }: AudienceListProps) {
  const client = useApiClient();
  const { locale } = useLocale();
  const list = useInfiniteQuery(listQuery(client, workspaceId, filter));
  if (list.data === undefined) return <LoadState failed={list.isError} />;
  const { comments, posts } = joined(list.data.pages);
  if (comments.length === 0) return <Empty filtered={Object.keys(filter).length > 0} />;
  return (
    <>
      <ul className="flex flex-col">
        {comments.map((comment) => {
          const about = posts.get(comment.destinationId);
          return (
            <li
              key={comment.id}
              className="grid items-start grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-t py-5 first:border-t-0"
            >
              {about === undefined ? (
                <span />
              ) : (
                <ChannelAvatar
                  provider={about.provider}
                  name={about.accountLabel}
                  locale={locale}
                />
              )}
              <div className="flex min-w-0 flex-col gap-3">
                {about === undefined ? null : <PostLine about={about} />}
                <Comment workspaceId={workspaceId} comment={comment} post={about} rights={rights} />
              </div>
            </li>
          );
        })}
      </ul>
      {list.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
        >
          {m.audience_more()}
        </Button>
      ) : null}
    </>
  );
}
