import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { useEffect, useMemo, useRef } from 'react';
import { browserTimeZone } from '../../../base/locale/browser.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as postText } from '../../../i18n/post.ts';
import { BrandFilter } from '../../../records/brands/brand-filter.tsx';
import type { Channel } from '../../../records/channels/queries.ts';
import { goneNote } from '../../../records/media/original.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { QueueThumb } from './thumb.tsx';
import type { Queue } from './use-queue.ts';

export type Channels = ReadonlyMap<string, Channel>;

interface QueueProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly queue: Queue;
  readonly channels: Channels;
}

interface Due {
  readonly when: string;
  readonly zone: string | null;
}

function useDue() {
  const { locale } = useLocale();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC',
    });
    const viewer = browserTimeZone();
    return ({ scheduleLocal, scheduleTz }: PostSummary) => {
      if (scheduleLocal === null) return { when: postText.post_schedule_none(), zone: null };
      const when = format.format(new Date(`${scheduleLocal}Z`));
      return { when, zone: scheduleTz === viewer ? null : scheduleTz };
    };
  }, [locale]);
}

function channelNames({ destinations }: PostSummary, channels: Channels): string {
  const names = destinations.flatMap((d) => channels.get(d.accountId)?.displayName ?? []);
  return [...new Set(names)].join(', ');
}

interface ItemProps {
  readonly item: PostSummary;
  readonly current: boolean;
  readonly channels: Channels;
  due(item: PostSummary): Due;
}

function QueueItem({ item, current, channels, due }: ItemProps) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (current) ref.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [current]);
  const names = channelNames(item, channels);
  const { when, zone } = due(item);
  const missing = goneNote(item.thumbnail?.original);
  return (
    <li ref={ref} className="shrink-0">
      <Link
        to="/posts/$postId"
        params={{ postId: item.id }}
        preload={false}
        aria-current={current ? 'page' : undefined}
        className={cn(
          'relative flex min-w-0 items-center gap-3 rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-ring xl:p-2.5',
          current ? 'bg-primary xl:bg-secondary' : 'hover:bg-card',
        )}
      >
        <QueueThumb item={item} />
        <span className="sr-only min-w-0 xl:not-sr-only xl:flex-1">
          <span className="line-clamp-2 break-words font-medium leading-snug">
            {item.excerpt === '' ? m.calendar_untitled() : item.excerpt}
          </span>
          <span className="mt-1 flex min-w-0 gap-1.5 text-[13px] text-muted-foreground">
            {names === '' ? null : <span className="truncate">{names}</span>}
            <span className="shrink-0">{when}</span>
          </span>
          {[zone, missing].map((line) =>
            line === null ? null : (
              <span key={line} className="block truncate text-[13px] text-muted-foreground">
                {line}
              </span>
            ),
          )}
        </span>
      </Link>
    </li>
  );
}

function Items({ postId, queue, channels }: QueueProps) {
  const due = useDue();
  const note = 'px-5 text-muted-foreground text-sm';
  if (queue.items === undefined) {
    return (
      <p role={queue.failed ? 'alert' : undefined} className={note}>
        {queue.failed ? postText.queue_failed() : m.loading()}
      </p>
    );
  }
  if (queue.items.length === 0 && queue.truncated) return null;
  if (queue.items.length === 0) return <p className={note}>{postText.queue_empty()}</p>;
  return (
    <ul className="flex min-h-0 gap-2 overflow-auto px-4 pb-3 xl:flex-col xl:gap-0.5 xl:px-2.5">
      {queue.items.map((item) => (
        <QueueItem
          key={item.id}
          item={item}
          current={item.id === postId}
          channels={channels}
          due={due}
        />
      ))}
    </ul>
  );
}

export function QueuePane(props: QueueProps) {
  const { workspaceId, queue } = props;
  return (
    <nav
      aria-labelledby="queue-title"
      className="flex min-h-0 min-w-0 flex-1 flex-col border-b xl:border-r xl:border-b-0"
    >
      <header className="flex flex-wrap items-center gap-3 px-5 pt-4 pb-3 xl:pt-6 xl:pb-4">
        <h2 id="queue-title" className="font-semibold text-[1.375rem] tracking-tight">
          {postText.queue_title()}
        </h2>
        <div className="ml-auto min-w-0 empty:hidden xl:order-last xl:ml-0 xl:basis-full">
          <BrandFilter workspaceId={workspaceId} brand={queue.brand} onChange={queue.setBrand} />
        </div>
        <span className="text-muted-foreground tabular-nums [:empty+&]:ml-auto xl:ml-auto">
          {queue.items?.length}
          {queue.truncated ? '+' : null}
        </span>
      </header>
      <Items {...props} />
      {queue.truncated ? (
        <p className="px-5 py-3 text-muted-foreground text-sm">{postText.queue_truncated()}</p>
      ) : null}
    </nav>
  );
}
