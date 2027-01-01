import { cn } from '@kronaut/ui';
import { lazy, Suspense } from 'react';
import { useFormat } from '../../../base/locale/format.ts';
import { SeriesSection } from '../../../content/series/section.tsx';
import { ANALYTICS_ROLES } from '../../../records/analytics/roles.ts';
import { AnalyticsSection } from '../../../records/analytics/section.tsx';
import type { Channel } from '../../../records/channels/queries.ts';
import { useNoteInStep } from '../../../records/media/use-note-in-step.ts';
import { canceledLive, DRAFT_ROLES, editableBy } from '../../../records/posts/permissions.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { summaryLabel } from '../../../records/posts/summary.ts';
import { ApprovalSection } from '../../../views/approvals/panel.tsx';
import type { ApprovalRequest } from '../../../views/approvals/queries.ts';
import { boundSlot } from '../../../views/approvals/summary.tsx';
import { useApproval } from '../../../views/approvals/use-approval.ts';
import { EVERGREEN_ROLES, EvergreenSection } from '../../../views/evergreen/section.tsx';
import { isSettled, PublishedActions } from '../published.tsx';
import { type Assets, hasDamaged } from '../stage/versions.ts';
import { Checks } from './checks.tsx';
import { Destinations } from './destinations.tsx';
import { When } from './when.tsx';

const PostEdit = lazy(() =>
  import('../../../composer/compose/compose-page.tsx').then((module) => ({
    default: module.PostEdit,
  })),
);

const PostComments = lazy(() =>
  import('../../../views/comments/post-comments.tsx').then((module) => ({
    default: module.PostComments,
  })),
);

const PostTags = lazy(() =>
  import('../../../content/tags/picker.tsx').then((module) => ({ default: module.PostTags })),
);

interface InfoProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly role: string;
  readonly channels: ReadonlyMap<string, Channel>;
  readonly assets: Assets;
  readonly loading: boolean;
}

function askedSlot(post: Post, request: ApprovalRequest | undefined) {
  const pending = post.publishSummary === 'draft' || post.publishSummary === 'in_review';
  if (request === undefined || !pending) return null;
  const holds =
    request.state === 'open' ||
    (request.state === 'approved' && request.postVersion === post.version);
  return holds ? boundSlot(request) : null;
}

function Head({ workspaceId, post, role }: Pick<InfoProps, 'workspaceId' | 'post' | 'role'>) {
  const request = useApproval(workspaceId, post)?.request;
  const editable = editableBy(role, post);
  return (
    <div className="flex flex-col items-start gap-4">
      {post.approval?.state === 'open' ? null : (
        <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-[13px] leading-none">
          {summaryLabel(post.publishSummary)}
        </span>
      )}
      <When post={post} settled={isSettled(post)} slot={askedSlot(post, request)} />
      {editable || canceledLive(post) ? (
        <Suspense fallback={null}>
          <PostEdit workspaceId={workspaceId} post={post} />
        </Suspense>
      ) : null}
      {editable ? null : <PublishedActions workspaceId={workspaceId} post={post} role={role} />}
    </div>
  );
}

const PLAIN =
  '[&>section]:rounded-none [&>section]:border-0 [&>section]:bg-transparent [&>section]:p-0 [&>section>h2]:font-medium [&>section>h2]:text-[13px] [&>section>h2]:text-muted-foreground';

export function Info(props: InfoProps) {
  const { workspaceId, post, role, channels, assets, loading } = props;
  const format = useFormat(post.scheduleTz);
  const stats = ANALYTICS_ROLES.has(role);
  const drafts = DRAFT_ROLES.has(role);
  const failed = post.destinations.some(({ lastErrorCode }) => lastErrorCode === 'media_damaged');
  useNoteInStep(workspaceId, { shown: hasDamaged(assets), said: failed ? true : null });
  return (
    <div className={cn('flex flex-col gap-8 px-5 py-6 lg:px-6', PLAIN)}>
      <Head workspaceId={workspaceId} post={post} role={role} />
      <ApprovalSection workspaceId={workspaceId} post={post} />
      <Destinations
        workspaceId={workspaceId}
        post={post}
        role={role}
        channels={channels}
        shared={{ workspaceId, assets, loading, stats, canKeep: drafts, format }}
      />
      {post.approval?.state === 'open' ? (
        <Checks workspaceId={workspaceId} post={post} channels={channels} assets={assets} />
      ) : null}
      {post.seriesId === null ? null : (
        <SeriesSection workspaceId={workspaceId} seriesId={post.seriesId} />
      )}
      <AnalyticsSection
        workspaceId={workspaceId}
        post={post}
        channels={channels}
        format={format}
        readable={stats}
      />
      <Suspense fallback={null}>
        <PostTags workspaceId={workspaceId} post={post} editable={drafts} />
      </Suspense>
      <EvergreenSection
        workspaceId={workspaceId}
        post={post}
        channels={channels}
        format={format}
        editable={EVERGREEN_ROLES.has(role)}
      />
      <Suspense fallback={null}>
        <PostComments workspaceId={workspaceId} postId={post.id} role={role} />
      </Suspense>
    </div>
  );
}
