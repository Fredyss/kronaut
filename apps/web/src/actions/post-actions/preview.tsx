import { appendSignature } from '@kronaut/compose/text';
import { Button, Modal } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { videoCoverUse } from '../../base/ui/video-cover.tsx';
import type { PreviewTarget } from '../../composer/compose/preview/preview.tsx';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import { goneNote } from '../../records/media/original.ts';
import { toDoc } from '../../records/posts/doc.ts';
import { type MediaAsset, postMediaQuery } from '../../records/posts/post-media.ts';
import { shownSignature } from '../../records/posts/post-signature.ts';
import { type Post, postQuery } from '../../records/posts/queries.ts';

const Previews = lazy(() => import('../../composer/compose/preview/preview.tsx'));

type Item = Post['items'][number];

function mainItem(post: Post, variant: number | null): Item | undefined {
  const items = variant === null ? post.items : (post.variants[variant]?.items ?? post.items);
  return items.find((item) => item.role === 'main') ?? items[0];
}

interface Thumb {
  readonly url: string | null;
  readonly video: boolean;
  readonly original: MediaAsset['original'];
}

function useThumbs(workspaceId: string, post: Post): ReadonlyMap<string, Thumb> {
  const client = useApiClient();
  const assets = useQuery(postMediaQuery(client, workspaceId, post)).data ?? [];
  return new Map(
    assets.map((asset) => [
      asset.id,
      {
        url: asset.previewUrl,
        video: asset.kind === 'video',
        original: asset.original,
      },
    ]),
  );
}

function coverOf(
  { cover }: Item['media'][number],
  destination: Post['destinations'][number],
  channel: Channel,
  thumbs: ReadonlyMap<string, Thumb>,
): NonNullable<PreviewTarget['cover']> | null {
  if (!cover) return null;
  const postType = channel.postTypes.find(({ id }) => id === destination.publishType);
  const picture = thumbs.get(cover.mediaId);
  return {
    picture: { kind: 'image', url: picture?.url ?? null, note: goneNote(picture?.original) },
    use: videoCoverUse(postType, destination.deliveryMode === 'reminder'),
  };
}

function targetsOf(
  post: Post,
  channels: readonly Channel[],
  thumbs: ReadonlyMap<string, Thumb>,
): PreviewTarget[] {
  const byId = new Map(channels.map((channel) => [channel.id, channel]));
  return post.destinations.flatMap((destination) => {
    const channel = byId.get(destination.accountId);
    const item = mainItem(post, destination.variant);
    if (channel === undefined || item === undefined) return [];
    const video = item.media.find((media) => thumbs.get(media.mediaId)?.video === true);
    const images = item.media
      .filter((media) => media !== video)
      .map((media) => ({
        id: media.mediaId,
        thumb: thumbs.get(media.mediaId)?.url ?? null,
        altText: media.altText ?? '',
        damaged: thumbs.get(media.mediaId)?.original === 'damaged',
      }));
    const clip = video === undefined ? undefined : thumbs.get(video.mediaId);
    return [
      {
        channel,
        doc: appendSignature(toDoc(item.doc), shownSignature(destination, channel)),
        images,
        video: null,
        poster: clip?.url ?? null,
        videoNote: goneNote(clip?.original),
        cover: video === undefined ? null : coverOf(video, destination, channel, thumbs),
        publishType: destination.publishType,
      },
    ];
  });
}

interface PostPreviewProps {
  readonly workspaceId: string;
  readonly post: Post;
}

function PostPreview({ workspaceId, post }: PostPreviewProps) {
  const client = useApiClient();
  const channels = useQuery(channelsQuery(client, workspaceId));
  const thumbs = useThumbs(workspaceId, post);
  if (channels.data === undefined) return null;
  const empty = <p className="text-muted-foreground text-sm">{m.post_preview_empty()}</p>;
  return (
    <Suspense fallback={null}>
      <Previews targets={targetsOf(post, channels.data, thumbs)} empty={empty} />
    </Suspense>
  );
}

export interface PreviewDialogProps {
  readonly workspaceId: string;
  readonly postId: string;
  onClose(): void;
}

export function PreviewDialog({ workspaceId, postId, onClose }: PreviewDialogProps) {
  const client = useApiClient();
  const post = useQuery(postQuery(client, workspaceId, postId));
  return (
    <Modal label={m.post_preview_title()} wide onCancel={onClose}>
      <div className="flex flex-col gap-4">
        {post.data === undefined ? (
          <p role={post.isError ? 'alert' : undefined} className="text-muted-foreground text-sm">
            {post.isError ? m.post_not_found() : m.loading()}
          </p>
        ) : (
          <PostPreview workspaceId={workspaceId} post={post.data} />
        )}
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            {m.close()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
