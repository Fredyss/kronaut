import { Card, CardContent, CardHeader, CardTitle } from '@kronaut/ui';
import { useEffect } from 'react';
import { useLocale } from '../../base/locale/context.ts';
import { useWallFormat } from '../../base/locale/format.ts';
import { minutesText } from '../../base/locale/minutes.ts';
import { networkBeside, providerUi } from '../../base/providers/ui.ts';
import { m } from '../../i18n/review.ts';
import { docParagraphs } from '../../records/posts/doc.ts';
import { NetworkLink } from '../../records/posts/network-link.tsx';
import { Comments } from './comments.tsx';
import { Decision } from './decision.tsx';
import { MediaList } from './media-list.tsx';
import { isProblem, outcomeText, useOutcome } from './outcome.ts';
import type { ReviewDestination, ReviewItem, ReviewPost } from './reviewer-queries.ts';

const ROLE_LABEL: Readonly<Record<ReviewItem['role'], (() => string) | null>> = {
  main: null,
  thread: () => m.review_reply(),
  comment: () => m.review_first_comment(),
};

function ItemView({ item, network }: { readonly item: ReviewItem; readonly network: string }) {
  const { locale } = useLocale();
  const label = ROLE_LABEL[item.role];
  const paragraphs = docParagraphs(item.doc).filter((paragraph) => paragraph.text !== '');
  return (
    <div className="flex flex-col gap-2">
      {label === null ? null : (
        <div className="flex flex-wrap gap-x-2 text-muted-foreground text-xs">
          <p className="font-medium">{label()}</p>
          {item.delayMinutes == null ? null : (
            <p>{m.review_delay({ time: minutesText(locale, item.delayMinutes) })}</p>
          )}
        </div>
      )}
      {paragraphs.length === 0 && item.media.length === 0 ? (
        <p className="text-muted-foreground text-sm italic">{m.review_no_text()}</p>
      ) : (
        paragraphs.map((paragraph) => (
          <p key={paragraph.key} className="whitespace-pre-wrap break-words text-sm">
            {paragraph.text}
          </p>
        ))
      )}
      <MediaList media={item.media} network={network} />
    </div>
  );
}

interface DestinationProps {
  readonly destination: ReviewDestination;
  readonly outsideApproval: boolean;
}

export function DestinationView({ destination, outsideApproval }: DestinationProps) {
  const network = providerUi(destination.network);
  const name = destination.channelName === '' ? network.name() : destination.channelName;
  const beside = networkBeside(name, destination.network);
  return (
    <section className="flex flex-col gap-3 border-t pt-3 first:border-t-0 first:pt-0">
      <h3 className="flex items-center gap-2 font-medium text-sm">
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${network.badge}`} />
        <span className="wrap-anywhere">{name}</span>
        {beside === null ? null : (
          <span className="font-normal text-muted-foreground">{beside}</span>
        )}
      </h3>
      <NetworkLink
        provider={destination.network}
        url={destination.remoteUrl}
        className="self-start text-sm underline underline-offset-4"
      />
      {outsideApproval ? (
        <p className="text-muted-foreground text-sm">{m.review_outside_approval()}</p>
      ) : null}
      {destination.items.map((item, index) => (
        <ItemView key={`${item.role}:${index}`} item={item} network={network.name()} />
      ))}
    </section>
  );
}

interface PostCardProps {
  readonly post: ReviewPost;
  readonly canComment: boolean;
  readonly canDecide: boolean;
  readonly verified: boolean;
  readonly locked: boolean;
}

export function PostCard({ post, canComment, canDecide, verified, locked }: PostCardProps) {
  const wall = useWallFormat();
  const [outcome, setOutcome] = useOutcome(post.id);
  const covered = canDecide ? post.approval?.destinationIds : undefined;
  const openId = post.approval?.requestId ?? null;
  const stale = outcome !== null && openId !== null && outcome.requestId !== openId;
  useEffect(() => {
    if (stale) setOutcome(null);
  }, [stale, setOutcome]);
  const current = stale ? null : outcome;
  const when =
    post.scheduleLocal === null || post.scheduleTz === null
      ? m.review_unscheduled()
      : m.review_scheduled({ time: wall(post.scheduleLocal), zone: post.scheduleTz });
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-base">{when}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {post.destinations.map((destination) => (
          <DestinationView
            key={destination.id}
            destination={destination}
            outsideApproval={covered !== undefined && !covered.includes(destination.id)}
          />
        ))}
        {post.approval !== null && canDecide ? (
          <Decision
            approval={post.approval}
            verified={verified}
            locked={locked}
            outcome={current}
            onOutcome={setOutcome}
          />
        ) : current === null ? null : (
          <p
            role={isProblem(current) ? 'alert' : 'status'}
            className="rounded-md border bg-card p-3 text-sm"
          >
            {outcomeText(current)}
          </p>
        )}
        <Comments postId={post.id} canComment={canComment} />
      </CardContent>
    </Card>
  );
}
