import { cn } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { channelsQuery } from '../../records/channels/queries.ts';
import { canComment, DRAFT_ROLES, SCHEDULE_ROLES } from '../../records/posts/permissions.ts';
import { pollDelay } from '../../records/posts/poll-delay.ts';
import { postMediaQuery } from '../../records/posts/post-media.ts';
import { type Post, postQuery } from '../../records/posts/queries.ts';
import { DecisionBar } from '../../views/approvals/panel.tsx';
import { useAddComment } from '../../views/comments/comment-queries.ts';
import { Info } from './info/info.tsx';
import { PostCompose } from './post-compose.tsx';
import { DecidedNotices } from './queue/decided.tsx';
import { type Decisions, useDecisions } from './queue/decisions.ts';
import { type Channels, QueuePane } from './queue/queue.tsx';
import { type Queue, useDecided, useQueue } from './queue/use-queue.ts';
import { Stage } from './stage/stage.tsx';
import { versionsOf } from './stage/versions.ts';

const route = getRouteApi('/app/posts/$postId');

type Workspace = Me['workspaces'][number];

interface PostViewProps {
  readonly workspace: Workspace;
  readonly post: Post;
  readonly channels: Channels;
  readonly queue: Queue;
  readonly decisions: Decisions;
}

function useAssets(workspaceId: string, post: Post) {
  const client = useApiClient();
  const { data, isPending } = useQuery(postMediaQuery(client, workspaceId, post));
  const assets = useMemo(() => new Map((data ?? []).map((asset) => [asset.id, asset])), [data]);
  return { assets, loading: isPending };
}

function PostView({ workspace, post, channels, queue, decisions }: PostViewProps) {
  const { assets, loading } = useAssets(workspace.id, post);
  const versions = useMemo(() => versionsOf(post, channels), [post, channels]);
  const { add, landed } = decisions;
  const onDecided = useDecided({ workspaceId: workspace.id, post, queue, add });
  const comment = useAddComment(workspace.id, post.id);
  const saveNote = (body: string) => comment.mutateAsync({ body });
  return (
    <>
      <div className="min-w-0 bg-card lg:col-start-1 lg:row-start-2 lg:overflow-y-auto xl:col-start-(--stage) xl:row-start-1">
        <Stage
          workspaceId={workspace.id}
          versions={versions}
          assets={assets}
          loading={loading}
          canKeep={DRAFT_ROLES.has(workspace.role)}
        />
      </div>
      <aside
        aria-label={m.post_title()}
        className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:overflow-y-auto lg:border-l xl:col-start-(--info) xl:row-start-1"
      >
        <Info
          workspaceId={workspace.id}
          post={post}
          role={workspace.role}
          channels={channels}
          assets={assets}
          loading={loading}
        />
      </aside>
      <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-20 min-w-0 border-t bg-background empty:hidden md:bottom-0 lg:static lg:col-start-1 lg:row-start-3 lg:border-t-0 lg:bg-card xl:col-start-(--stage) xl:row-start-2">
        <DecisionBar
          workspaceId={workspace.id}
          post={post}
          arrived={landed !== undefined && landed.postId !== post.id}
          onDecided={onDecided}
          saveNote={canComment(workspace.role) ? saveNote : undefined}
        />
      </div>
    </>
  );
}

function usePost(workspaceId: string, postId: string) {
  const client = useApiClient();
  return useQuery({
    ...postQuery(client, workspaceId, postId),
    refetchInterval: (query) => pollDelay(query.state.data, Date.now()),
  });
}

// The queue stays while the next post loads, so moving through it doesn't make the page jump.
function useQueueShown(workspace: Workspace, post: Post | undefined): boolean {
  const last = useRef(false);
  const shown = post === undefined ? last.current : post.approval?.state === 'open';
  useEffect(() => {
    last.current = shown;
  }, [shown]);
  return shown && workspace.canApprove;
}

function Grid({ queued, children }: { readonly queued: boolean; readonly children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_minmax(0,1fr)_auto] xl:grid-rows-[minmax(0,1fr)_auto]',
        queued
          ? 'xl:grid-cols-[19.75rem_minmax(0,1fr)_21rem] xl:[--info:3] xl:[--stage:2]'
          : 'xl:[--info:2] xl:[--stage:1]',
      )}
    >
      {children}
    </div>
  );
}

function PostStatus({
  workspace,
  postId,
  decisions,
}: {
  readonly workspace: Workspace;
  readonly postId: string;
  readonly decisions: Decisions;
}) {
  const client = useApiClient();
  const post = usePost(workspace.id, postId);
  const list = useQuery(channelsQuery(client, workspace.id)).data;
  const channels = useMemo(() => new Map((list ?? []).map((c) => [c.id, c])), [list]);
  const queued = useQueueShown(workspace, post.data);
  const queue = useQueue(workspace.id, queued);
  const missing = post.isError && post.data === undefined;
  return (
    <Grid queued={queued}>
      {queued ? (
        <div className="flex min-h-0 min-w-0 flex-col lg:col-span-2 xl:col-span-1 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <QueuePane workspaceId={workspace.id} postId={postId} queue={queue} channels={channels} />
        </div>
      ) : null}
      {post.data === undefined ? (
        <p
          role={missing ? 'alert' : undefined}
          className={cn('p-6 text-sm', missing ? 'text-destructive' : 'text-muted-foreground')}
        >
          {missing ? m.post_not_found() : m.loading()}
        </p>
      ) : (
        <PostView
          key={postId}
          workspace={workspace}
          post={post.data}
          channels={channels}
          queue={queue}
          decisions={decisions}
        />
      )}
    </Grid>
  );
}

export function PostPage() {
  const client = useApiClient();
  const { postId } = route.useParams();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  const canSchedule = workspace !== undefined && SCHEDULE_ROLES.has(workspace.role);
  const decisions = useDecisions(workspace?.id ?? '', postId, canSchedule);
  const title = useRef<HTMLHeadingElement>(null);
  const { landed } = decisions;
  useEffect(() => {
    if (landed !== undefined) title.current?.focus({ preventScroll: true });
  }, [landed]);
  return (
    <div className="relative flex min-w-0 flex-1 flex-col lg:h-[calc(100svh-3.5rem)] lg:flex-none">
      <h1 ref={title} tabIndex={-1} className="sr-only">
        {m.post_title()}
      </h1>
      {workspace === undefined ? null : (
        <>
          <DecidedNotices
            decisions={decisions}
            workspaceId={workspace.id}
            postId={postId}
            canSchedule={canSchedule}
          />
          <PostStatus workspace={workspace} postId={postId} decisions={decisions} />
          <PostCompose workspaceId={workspace.id} postId={postId} role={workspace.role} />
        </>
      )}
    </div>
  );
}
