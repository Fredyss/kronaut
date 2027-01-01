import { Link } from '@tanstack/react-router';
import type { Formats } from '../../base/locale/formats.ts';
import { m } from '../../base/locale/i18n.ts';
import { reasonLabel } from '../../lists/inbox/reasons.ts';
import { httpsUrl } from '../../records/posts/destinations.ts';
import { notificationLine, notificationTarget } from './kinds.ts';
import type { NotificationItem } from './queries.ts';

interface RowProps {
  readonly item: NotificationItem;
  readonly formats: Formats;
  onOpen(item: NotificationItem): void;
}

function Excerpt({ excerpt }: { readonly excerpt: string | null }) {
  if (excerpt === null) return null;
  return (
    <span className="line-clamp-2 break-words text-sm">
      {excerpt === '' ? m.calendar_untitled() : excerpt}
    </span>
  );
}

interface VideoLinkProps {
  readonly url: string | null;
  onOpen(): void;
}

function VideoLink({ url, onOpen }: VideoLinkProps) {
  const link = httpsUrl(url);
  if (link === null) return null;
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      className="ml-6 inline-block pb-2 text-sm underline underline-offset-4"
    >
      {m.notification_open_video()}
    </a>
  );
}

export function NotificationRow({ item, formats, onOpen }: RowProps) {
  const unread = item.readAt === null;
  return (
    <li>
      <Link
        {...notificationTarget(item)}
        onClick={() => onOpen(item)}
        className="flex gap-2 rounded-md p-2 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="mt-1.5 size-2 shrink-0">
          {unread ? (
            <>
              <span aria-hidden="true" className="block size-2 rounded-full bg-primary" />
              <span className="sr-only">{m.notifications_unread()}</span>
            </>
          ) : null}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={unread ? 'font-medium' : undefined}>{notificationLine(item)}</span>
          {item.reason === null ? null : (
            <span className="text-muted-foreground text-sm">{reasonLabel(item.reason)}</span>
          )}
          <Excerpt excerpt={item.excerpt} />
          <time dateTime={item.createdAt} className="text-muted-foreground text-xs">
            {formats.stamp.format(new Date(item.createdAt))}
          </time>
        </span>
      </Link>
      <VideoLink url={item.videoUrl} onOpen={() => onOpen(item)} />
    </li>
  );
}
