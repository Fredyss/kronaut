import { buttonVariants, cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';
import type { Formats } from '../../base/locale/formats.ts';
import { m } from '../../base/locale/i18n.ts';
import { ChannelAvatar } from '../../base/providers/icon.tsx';
import { networkBeside, providerUi } from '../../base/providers/ui.ts';
import { m as inboxText } from '../../i18n/inbox.ts';
import { httpsUrl, stateLabel } from '../../records/posts/destinations.ts';
import { coveredBy } from '../../records/standing-approvals/covered.ts';
import { StandingNotice } from '../../records/standing-approvals/notice.tsx';
import type { NeedsActionItem } from './queries.ts';
import { RECONNECT, reasonLabel } from './reasons.ts';
import { RowActions } from './row-actions.tsx';

interface RowProps {
  readonly workspaceId: string;
  readonly item: NeedsActionItem;
  readonly formats: Formats;
}

function Channel({ item }: { readonly item: NeedsActionItem }) {
  return (
    <p className="flex min-w-0 flex-wrap gap-x-2 text-[13px] text-muted-foreground">
      {item.accountLabel === '' ? null : <span className="truncate">{item.accountLabel}</span>}
      {item.accountHandle === null ? null : <span className="truncate">{item.accountHandle}</span>}
      <span>{networkBeside(item.accountLabel, item.provider)}</span>
    </p>
  );
}

function Status({ item, formats }: Omit<RowProps, 'workspaceId'>) {
  const link = httpsUrl(item.remoteUrl);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          className={cn(
            'size-2 rounded-full',
            item.state === 'failed' ? 'bg-destructive' : 'bg-waiting',
          )}
        />
        <span>{stateLabel(item.state)}</span>
      </span>
      {item.reason === null ? null : <span>{reasonLabel(item.reason)}</span>}
      {item.scheduledAt === null ? null : (
        <time dateTime={item.scheduledAt} className="text-muted-foreground">
          {m.post_scheduled_at({ when: formats.stamp.format(new Date(item.scheduledAt)) })}
        </time>
      )}
      {link === null ? null : (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          {m.post_view()}
        </a>
      )}
    </div>
  );
}

export function InboxRow({ workspaceId, item, formats }: RowProps) {
  const headingId = useId();
  const name = item.accountLabel === '' ? providerUi(item.provider).name() : item.accountLabel;
  const reconnect = item.state === 'blocked' && item.reason !== null && RECONNECT.has(item.reason);
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-t py-5 first:border-t-0 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
      <div className="self-start">
        <ChannelAvatar provider={item.provider} name={name} locale={formats.locale} />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 id={headingId} className="min-w-0 font-medium leading-snug">
          <Link
            to="/posts/$postId"
            params={{ postId: item.postId }}
            className="line-clamp-2 break-words underline-offset-4 hover:underline"
          >
            {item.excerpt === '' ? m.calendar_untitled() : item.excerpt}
          </Link>
        </h2>
        <Channel item={item} />
        <Status item={item} formats={formats} />
      </div>
      <div className="col-start-2 flex min-w-0 flex-wrap items-start gap-2 lg:col-start-3 lg:max-w-sm lg:justify-end">
        {reconnect ? (
          <Link to="/channels" className={buttonVariants({ size: 'sm' })}>
            {inboxText.inbox_reconnect()}
          </Link>
        ) : null}
        <RowActions workspaceId={workspaceId} item={item} describedBy={headingId} />
      </div>
      <div className="col-start-2 empty:hidden lg:col-span-2">
        <StandingNotice
          workspaceId={workspaceId}
          covered={coveredBy([item])}
          channelName={() => name}
        />
      </div>
    </li>
  );
}
