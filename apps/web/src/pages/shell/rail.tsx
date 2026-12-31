import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { Logo } from '../../base/ui/logo.tsx';
import { InboxBadge } from '../../lists/inbox/nav-link.tsx';
import { ANALYTICS_ROLES } from '../../records/analytics/roles.ts';
import { AudienceBadge } from '../../views/audience/badge.tsx';
import { AUDIENCE_ROLES } from '../../views/audience/roles.ts';
import {
  AnalyticsIcon,
  CalendarIcon,
  ChannelsIcon,
  CommentsIcon,
  InboxIcon,
  MediaIcon,
  SettingsIcon,
} from './icons.tsx';

const ITEM =
  'group/item relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-center font-medium px-px text-[10px] tracking-tight text-muted-foreground leading-tight sm:text-[11px] sm:tracking-normal hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 aria-[current=page]:text-foreground md:flex-none md:p-0';
const TILE =
  'relative flex h-7 w-12 items-center justify-center rounded-lg group-hover/item:bg-accent group-aria-[current=page]/item:bg-primary group-aria-[current=page]/item:text-primary-foreground md:size-11';
const LABEL =
  'max-w-full break-words hoverable:pointer-events-none hoverable:absolute hoverable:top-1/2 hoverable:left-full hoverable:z-40 hoverable:ml-2 hoverable:max-w-none hoverable:-translate-y-1/2 hoverable:whitespace-nowrap hoverable:rounded-sm hoverable:bg-primary hoverable:px-2.5 hoverable:py-1.5 hoverable:text-primary-foreground hoverable:text-xs hoverable:opacity-0 hoverable:group-hover/item:opacity-100 hoverable:group-focus-visible/item:opacity-100';

interface RailLinkProps {
  readonly to: '/' | '/inbox' | '/comments' | '/media' | '/analytics' | '/channels' | '/settings';
  readonly label: string;
  readonly icon: ReactNode;
  readonly badge?: ReactNode;
  readonly className?: string;
}

function RailLink({ to, label, icon, badge, className }: RailLinkProps) {
  return (
    <Link
      to={to}
      className={cn(ITEM, className)}
      activeOptions={{ exact: to === '/', includeSearch: false }}
    >
      <span className={TILE}>
        {icon}
        {badge}
      </span>
      <span className={LABEL}>{label}</span>
    </Link>
  );
}

interface WorkspaceLinksProps {
  readonly workspaceId: string;
  readonly role: string;
}

function WorkspaceLinks({ workspaceId, role }: WorkspaceLinksProps) {
  return (
    <>
      <RailLink to="/" label={m.calendar_title()} icon={<CalendarIcon />} />
      <RailLink
        to="/inbox"
        label={m.nav_inbox()}
        icon={<InboxIcon />}
        badge={<InboxBadge workspaceId={workspaceId} />}
      />
      {AUDIENCE_ROLES.has(role) ? (
        <RailLink
          to="/comments"
          label={m.nav_audience()}
          icon={<CommentsIcon />}
          badge={<AudienceBadge workspaceId={workspaceId} />}
        />
      ) : null}
      <RailLink to="/media" label={m.nav_media()} icon={<MediaIcon />} />
      {ANALYTICS_ROLES.has(role) ? (
        <RailLink to="/analytics" label={m.analytics_title()} icon={<AnalyticsIcon />} />
      ) : null}
      <RailLink to="/channels" label={m.nav_channels()} icon={<ChannelsIcon />} />
    </>
  );
}

interface RailProps {
  readonly workspace: { readonly id: string; readonly role: string } | undefined;
}

export function Rail({ workspace }: RailProps) {
  return (
    <nav
      aria-label={m.nav_label()}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-background px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:sticky md:top-0 md:h-svh md:w-16 md:shrink-0 md:flex-col md:items-center md:gap-2 md:border-t-0 md:border-r md:py-4"
    >
      <span className="mb-4 hidden md:flex">
        <Logo />
        <span className="sr-only">{m.app_name()}</span>
      </span>
      {workspace === undefined ? null : (
        <WorkspaceLinks workspaceId={workspace.id} role={workspace.role} />
      )}
      <RailLink
        to="/settings"
        label={m.settings_title()}
        icon={<SettingsIcon />}
        className="md:mt-auto"
      />
    </nav>
  );
}
