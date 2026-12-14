import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { SeriesSection } from '../../content/series/section.tsx';
import { ANALYTICS_ROLES } from '../../records/analytics/roles.ts';
import { AnalyticsSection } from '../../records/analytics/section.tsx';
import { channelsQuery } from '../../records/channels/queries.ts';
import { pollDelay } from '../../records/posts/destinations.ts';
import { DRAFT_ROLES } from '../../records/posts/permissions.ts';
import { canceledLive, editableBy } from '../../records/posts/post-editable.ts';
import { type Post, postQuery } from '../../records/posts/queries.ts';
import { summaryLabel } from '../../records/posts/summary.ts';
import { ApprovalSection } from '../../views/approvals/panel.tsx';
import { EVERGREEN_ROLES, EvergreenSection } from '../../views/evergreen/section.tsx';
import { Content, Destinations } from './destinations.tsx';
import { PostCompose } from './post-compose.tsx';
import { isSettled, PublishedView } from './published.tsx';

const route = getRouteApi('/app/posts/$postId');

const PostEdit = lazy(() =>
  import('../../composer/compose/compose-page.tsx').then((module) => ({
    default: module.PostEdit,
  })),
);

const PostComments = lazy(() =>
  import('../../views/comments/post-comments.tsx').then((module) => ({
    default: module.PostComments,
  })),
);

const PostTags = lazy(() =>
  import('../../content/tags/picker.tsx').then((module) => ({ default: module.PostTags })),
);

function scheduleLine(post: Post, format: (iso: string) => string): string {
  const at = post.destinations.flatMap((d) => d.scheduledAt ?? []).sort()[0] ?? null;
  if (post.scheduleMode === 'asap') return m.post_schedule_asap();
  if (at === null) return m.post_schedule_none();
  return post.scheduleTz === null
    ? m.post_schedule_at({ when: format(at) })
    : m.post_schedule_at_tz({ when: format(at), tz: post.scheduleTz });
}

function publishedLine(post: Post, format: (iso: string) => string): string {
  const at = post.destinations.flatMap((d) => d.publishedAt ?? []).sort()[0];
  return at === undefined ? scheduleLine(post, format) : m.post_published_at({ when: format(at) });
}

function PostStatus({
  workspaceId,
  postId,
  role,
}: {
  readonly workspaceId: string;
  readonly postId: string;
  readonly role: string;
}) {
  const client = useApiClient();
  const post = useQuery({
    ...postQuery(client, workspaceId, postId),
    refetchInterval: (query) => pollDelay(query.state.data, Date.now()),
  });
  const channels = useQuery(channelsQuery(client, workspaceId));
  const format = useFormat(post.data?.scheduleTz ?? null);
  if (post.isError && post.data === undefined) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {m.post_not_found()}
      </p>
    );
  }
  if (post.data === undefined)
    return <p className="text-muted-foreground text-sm">{m.loading()}</p>;
  const data = post.data;
  const byId = new Map((channels.data ?? []).map((channel) => [channel.id, channel]));
  const settled = isSettled(data);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-sm">
          {summaryLabel(data.publishSummary)}
        </span>
        {settled ? null : (
          <span className="text-muted-foreground text-sm">{scheduleLine(data, format)}</span>
        )}
      </div>
      {editableBy(role, data) || canceledLive(data) ? (
        <Suspense fallback={null}>
          <PostEdit workspaceId={workspaceId} post={data} />
        </Suspense>
      ) : null}
      {settled ? (
        <PublishedView
          workspaceId={workspaceId}
          post={data}
          role={role}
          time={publishedLine(data, format)}
          content={<Content item={data.items[0]} />}
        />
      ) : null}
      <Suspense fallback={null}>
        <PostTags workspaceId={workspaceId} post={data} editable={DRAFT_ROLES.has(role)} />
      </Suspense>
      <ApprovalSection workspaceId={workspaceId} post={data} />
      <Suspense fallback={null}>
        <PostComments workspaceId={workspaceId} postId={data.id} role={role} />
      </Suspense>
      {data.seriesId === null ? null : (
        <SeriesSection workspaceId={workspaceId} seriesId={data.seriesId} />
      )}
      <EvergreenSection
        workspaceId={workspaceId}
        post={data}
        channels={byId}
        format={format}
        editable={EVERGREEN_ROLES.has(role)}
      />
      {settled ? null : (
        <article className="flex flex-col gap-3 rounded-xl border p-4">
          <Content item={data.items[0]} />
        </article>
      )}
      <AnalyticsSection
        workspaceId={workspaceId}
        post={data}
        channels={byId}
        format={format}
        readable={ANALYTICS_ROLES.has(role)}
      />
      <Destinations workspaceId={workspaceId} post={data} channels={byId} format={format} />
    </>
  );
}

export function PostPage() {
  const client = useApiClient();
  const { postId } = route.useParams();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <h1 className="font-semibold text-2xl tracking-tight">{m.post_title()}</h1>
      {workspace === undefined ? null : (
        <>
          <PostStatus workspaceId={workspace.id} postId={postId} role={workspace.role} />
          <PostCompose workspaceId={workspace.id} postId={postId} role={workspace.role} />
        </>
      )}
    </section>
  );
}
