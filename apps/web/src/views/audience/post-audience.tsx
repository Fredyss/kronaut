import { Button } from '@kronaut/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useFormat } from '../../base/locale/format.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m } from '../../i18n/audience.ts';
import { httpsUrl } from '../../records/posts/destinations.ts';
import { Comment } from './comment.tsx';
import { type AudienceComment, type AudiencePost, joined, listQuery } from './queries.ts';
import type { Rights } from './roles.ts';

interface DestinationProps {
  readonly workspaceId: string;
  readonly about: AudiencePost;
  readonly comments: readonly AudienceComment[];
  readonly complete: boolean;
  readonly rights: Rights;
}

function More({ about }: Pick<DestinationProps, 'about'>) {
  const network = providerUi(about.provider).name();
  const url = httpsUrl(about.url);
  return (
    <p className="text-muted-foreground text-sm">
      {m.audience_more_on_network({ network })}{' '}
      {url === null ? null : (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          {m.audience_open({ network })}
        </a>
      )}
    </p>
  );
}

const NOT_READ: Record<Exclude<AudiencePost['reading'], 'on'>, (post: AudiencePost) => string> = {
  ended: ({ provider }) => m.audience_ended({ network: providerUi(provider).name() }),
  post_gone: ({ provider }) => m.audience_post_gone({ network: providerUi(provider).name() }),
  reconnect: ({ accountLabel }) => m.audience_reconnect({ channel: accountLabel }),
};

function State({ about, empty }: Pick<DestinationProps, 'about'> & { readonly empty: boolean }) {
  const { reading, lastReadAt, more } = about;
  if (reading === 'on' && (!empty || lastReadAt === null || more)) return null;
  return (
    <p className="text-muted-foreground text-sm">
      {reading === 'on' ? m.audience_none() : NOT_READ[reading](about)}
    </p>
  );
}

function Destination({ workspaceId, about, comments, complete, rights }: DestinationProps) {
  const format = useFormat(null);
  const { lastReadAt } = about;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium text-lg">
        {m.audience_on_network({ network: providerUi(about.provider).name() })}
      </h2>
      <p className="text-muted-foreground text-xs">
        {about.accountLabel} ·{' '}
        {lastReadAt === null
          ? m.audience_never_checked()
          : m.audience_checked({ when: format(lastReadAt) })}
      </p>
      <State about={about} empty={complete && comments.length === 0} />
      <ul className="flex flex-col gap-3">
        {comments.map((comment) => (
          <li key={comment.id} className="rounded-md bg-muted p-3">
            <Comment workspaceId={workspaceId} comment={comment} post={about} rights={rights} />
          </li>
        ))}
      </ul>
      {about.more && about.reading === 'on' ? <More about={about} /> : null}
    </section>
  );
}

interface PostAudienceProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly rights: Rights;
}

export function PostAudience({ workspaceId, postId, rights }: PostAudienceProps) {
  const client = useApiClient();
  const list = useInfiniteQuery(listQuery(client, workspaceId, { post: postId }));
  if (list.isError && list.data === undefined) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {m.audience_load_failed()}
      </p>
    );
  }
  const { comments, posts } = joined(list.data?.pages ?? []);
  return (
    <>
      {[...posts.values()].map((about) => (
        <Destination
          key={about.destinationId}
          workspaceId={workspaceId}
          about={about}
          comments={comments.filter((one) => one.destinationId === about.destinationId)}
          complete={!list.hasNextPage}
          rights={rights}
        />
      ))}
      {list.hasNextPage ? (
        <Button
          type="button"
          size="sm"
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
