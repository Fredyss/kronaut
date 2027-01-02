import { toPlainText } from '@kronaut/compose/text';
import { type ComponentType, type ReactNode, useId } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import {
  VideoCover,
  type VideoCoverPicture,
  type VideoCoverUse,
} from '../../../base/ui/video-cover.tsx';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Doc } from '../../../records/posts/doc.ts';
import { Chat } from './chat.tsx';
import { MediaGrid } from './media-grid.tsx';
import type { CardProps, PreviewImage } from './parts.tsx';
import { ProFeed } from './pro-feed.tsx';
import { Reel } from './reel.tsx';
import { type PreviewReply, WithReplies } from './replies.tsx';
import { ShortFeed } from './short-feed.tsx';

export interface PreviewTarget {
  readonly channel: Channel;
  readonly doc: Doc;
  readonly images: readonly PreviewImage[];
  readonly video: string | null;
  readonly poster?: string | null;
  readonly videoNote?: string | null;
  readonly cover?: { readonly picture: VideoCoverPicture; readonly use: VideoCoverUse } | null;
  readonly publishType: string;
  readonly replies?: readonly PreviewReply[];
}

export interface PreviewsProps {
  readonly targets: readonly PreviewTarget[];
  readonly empty?: ReactNode;
  readonly stacked?: boolean;
  readonly bare?: boolean;
}

const CARDS: Partial<Record<Channel['preview'], ComponentType<CardProps>>> = {
  'short-feed': ShortFeed,
  'pro-feed': ProFeed,
  'media-grid': MediaGrid,
  'vertical-video': Reel,
  chat: Chat,
};

function cardFor({ channel, publishType }: PreviewTarget): ComponentType<CardProps> | undefined {
  return publishType === 'reel' ? Reel : CARDS[channel.preview];
}

function posterOf({ cover, poster = null }: PreviewTarget): string | null {
  if (cover?.picture.kind !== 'image' || cover.use.setBy === 'nobody') return poster;
  return cover.picture.url ?? poster;
}

function aspectOf({ channel, publishType }: PreviewTarget) {
  return channel.postTypes.find((postType) => postType.id === publishType)?.imageAspect ?? null;
}

export default function Previews({
  targets,
  empty = null,
  stacked = false,
  bare = false,
}: PreviewsProps) {
  const titleId = useId();
  const cards = targets.flatMap((target) => {
    const Card = cardFor(target);
    if (Card === undefined) return [];
    const { channel, replies, cover } = target;
    const main = (
      <Card
        key={channel.id}
        channel={channel}
        text={toPlainText(target.doc)}
        images={target.images}
        video={target.video}
        poster={posterOf(target)}
        videoNote={target.videoNote ?? null}
        aspect={aspectOf(target)}
      />
    );
    const card = cover ? (
      <div key={channel.id} className="flex w-full max-w-md flex-col gap-4">
        {main}
        <VideoCover {...cover} network={providerUi(channel.provider).name()} />
      </div>
    ) : (
      main
    );
    if (replies === undefined) return [card];
    return [
      <WithReplies key={channel.id} channel={channel} replies={replies}>
        {card}
      </WithReplies>,
    ];
  });
  if (cards.length === 0) return empty;
  return (
    <section className="flex flex-col gap-3" aria-labelledby={titleId}>
      <h2 id={titleId} className={bare ? 'sr-only' : 'font-medium text-sm'}>
        {m.compose_preview_title()}
      </h2>
      <div
        className={
          stacked
            ? 'grid grid-cols-[minmax(0,1fr)] justify-items-center gap-4'
            : 'grid gap-4 sm:grid-cols-2'
        }
      >
        {cards}
      </div>
    </section>
  );
}
