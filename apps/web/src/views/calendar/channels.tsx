import { buttonVariants, cn } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useId, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../base/api/client.ts';
import { useLocale } from '../../base/locale/context.ts';
import { m } from '../../base/locale/i18n.ts';
import { ChannelAvatar } from '../../base/providers/icon.tsx';
import { providerUi } from '../../base/providers/ui.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import { statusLabel } from '../../records/channels/status-label.ts';
import { WAITING_TEXT } from './entry/parts.tsx';
import { ChevronsLeft, Plus } from './icons.tsx';

const STORAGE_KEY = 'kronaut.calendar.sidebar';
const EXPIRY_WARNING_HOURS = 7 * 24;
const STRIP_MAX = 5;

function storedExpanded(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'expanded';
  } catch {
    return false;
  }
}

function storeExpanded(expanded: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, expanded ? 'expanded' : 'collapsed');
  } catch {}
}

export function useChannelPanel() {
  const [expanded, setExpanded] = useState(storedExpanded);
  const panelId = useId();
  const toggle = () => {
    storeExpanded(!expanded);
    setExpanded(!expanded);
  };
  return { expanded, panelId, toggle };
}

type PanelState = ReturnType<typeof useChannelPanel>;

function channelHint(channel: Channel, locale: string): string | null {
  if (channel.status !== 'active') return statusLabel(channel.status);
  if (channel.accessExpiresAt === null) return null;
  const expires = Temporal.Instant.from(channel.accessExpiresAt);
  const soon = Temporal.Now.instant().add({ hours: EXPIRY_WARNING_HOURS });
  if (Temporal.Instant.compare(expires, soon) > 0) return null;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    expires.epochMilliseconds,
  );
  return m.channels_expires({ date });
}

function useHinted(workspaceId: string) {
  const client = useApiClient();
  const { locale } = useLocale();
  const channels = useQuery(channelsQuery(client, workspaceId)).data;
  return channels?.map((channel) => ({ channel, hint: channelHint(channel, locale), locale }));
}

type Hinted = NonNullable<ReturnType<typeof useHinted>>[number];

function StripAvatar({ channel, hint, locale }: Hinted) {
  const parts = new Set([channel.displayName, providerUi(channel.provider).name(), hint]);
  const label = [...parts].filter((part) => part !== null).join(', ');
  return (
    <Link
      to="/channels"
      aria-label={label}
      title={label}
      className="relative flex rounded-full opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-offset-2"
    >
      <ChannelAvatar provider={channel.provider} name={channel.displayName} locale={locale} />
      {hint === null ? null : (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-waiting ring-2 ring-background"
        />
      )}
    </Link>
  );
}

interface StripProps {
  readonly workspaceId: string;
  readonly panel: PanelState;
}

export function ChannelStrip({ workspaceId, panel }: StripProps) {
  const { expanded, panelId, toggle } = panel;
  const hinted = useHinted(workspaceId) ?? [];
  const urgent = [
    ...hinted.filter(({ hint }) => hint !== null),
    ...hinted.filter(({ hint }) => hint === null),
  ];
  const label = expanded
    ? calendarText.calendar_sidebar_collapse()
    : calendarText.calendar_sidebar_expand();
  const shown = urgent.length > STRIP_MAX ? STRIP_MAX - 1 : urgent.length;
  const hidden = urgent.length - shown;
  return (
    <div className="flex items-center gap-2.5 max-md:-order-1 max-md:w-full">
      {expanded ? null : (
        <ul aria-label={m.nav_channels()} className="flex items-center gap-2.5 empty:hidden">
          {urgent.slice(0, shown).map((item) => (
            <li key={item.channel.id}>
              <StripAvatar {...item} />
            </li>
          ))}
        </ul>
      )}
      {!expanded && hidden > 0 ? (
        <span className="text-[0.8125rem] text-muted-foreground">
          {calendarText.calendar_more_channels({ count: hidden })}
        </span>
      ) : null}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        aria-label={label}
        title={label}
        onClick={toggle}
        className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'size-9' })}
      >
        <span
          className={cn(
            'flex transition-transform',
            expanded ? 'rotate-90 md:rotate-0' : '-rotate-90 md:rotate-180',
          )}
        >
          <ChevronsLeft />
        </span>
      </button>
    </div>
  );
}

function PanelRow({ channel, hint, locale }: Hinted) {
  const network = providerUi(channel.provider).name();
  return (
    <Link
      to="/channels"
      className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-foreground"
    >
      <ChannelAvatar provider={channel.provider} name={channel.displayName} locale={locale} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-sm">{channel.displayName}</span>
        {channel.displayName === network ? null : (
          <span className="truncate text-muted-foreground text-xs">{network}</span>
        )}
        {hint === null ? null : (
          <span className={cn('truncate font-medium text-xs', WAITING_TEXT)}>{hint}</span>
        )}
      </span>
    </Link>
  );
}

export function ChannelPanel({ workspaceId, panel }: StripProps) {
  const channels = useHinted(workspaceId);
  return (
    <aside
      id={panel.panelId}
      aria-label={m.nav_channels()}
      className="flex shrink-0 flex-col gap-3 border-t p-3 md:w-60 md:border-r"
    >
      <h2 className="px-2 pt-1 font-medium text-muted-foreground text-sm">{m.nav_channels()}</h2>
      {channels?.length === 0 ? (
        <p className="px-2 text-muted-foreground text-sm">{m.channels_empty_title()}</p>
      ) : (
        <ul className="flex flex-col gap-0.5 empty:hidden">
          {channels?.map((item) => (
            <li key={item.channel.id}>
              <PanelRow {...item} />
            </li>
          ))}
        </ul>
      )}
      <Link to="/channels" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
        <Plus />
        {calendarText.calendar_add_channel()}
      </Link>
    </aside>
  );
}
