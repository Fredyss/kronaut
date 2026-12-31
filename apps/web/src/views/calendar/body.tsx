import { type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import type { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../base/api/client.ts';
import type { Formats } from '../../base/locale/formats.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import { canShareForReview } from '../../records/posts/permissions.ts';
import { pollDelay } from '../../records/posts/poll-delay.ts';
import {
  draftsQuery,
  type PostFilter,
  type PostList,
  type PostSummary,
  postsRangeQuery,
} from '../../records/posts/queries.ts';
import { CopyOffer } from './copy-offer.tsx';
import { DayView } from './day-view.tsx';
import { Drafts } from './drafts.tsx';
import { EmptyState } from './empty-state.tsx';
import { CalendarCompose, EntryActionsProvider } from './entry/actions.tsx';
import { byDay } from './entry/entries.ts';
import { HINT_ID } from './entry/frame.tsx';
import type { GridProps } from './grid.ts';
import { ListView } from './list-view.tsx';
import { MonthGrid } from './month-view.tsx';
import type { CalendarView } from './search.ts';
import { PruneSelection, SelectionProvider } from './selection.tsx';
import type { VisibleRange } from './time.ts';
import { UndoNotice } from './undo.tsx';
import { type Mover, useMover } from './use-mover.ts';
import { WeekView } from './week-view.tsx';

const CALENDAR_POLL_MS = 30_000;
const THUMBNAIL_POLL_MS = 20 * 60_000;

type Summary = PostSummary;

const channelsById = (channels: readonly Channel[]) => new Map(channels.map((c) => [c.id, c]));

const NO_CHANNELS: ReadonlyMap<string, Channel> = new Map();

const idOf = (post: Summary) => post.id;

function calendarPollDelay(items: readonly Summary[] | undefined, now: number): number | false {
  // Thumbnail URLs expire after half an hour at the earliest.
  const pictured = items?.some((item) => item.thumbnail?.url != null) === true;
  let soonest: number | false = pictured ? THUMBNAIL_POLL_MS : false;
  for (const item of items ?? []) {
    const delay = pollDelay(item, now);
    if (delay !== false && (soonest === false || delay < soonest)) soonest = delay;
  }
  return soonest === false ? false : Math.max(soonest, CALENDAR_POLL_MS);
}

interface BodyProps {
  readonly workspaceId: string;
  readonly role: string;
  readonly view: CalendarView;
  readonly range: VisibleRange;
  readonly current: Temporal.PlainDate;
  readonly now: string;
  readonly clock: Temporal.Instant;
  readonly formats: Formats;
  readonly filter: PostFilter;
}

export function CalendarBody(props: BodyProps) {
  const { workspaceId, role, view, range, formats } = props;
  const { mover, moves, copier } = useMover({
    workspaceId,
    role,
    view,
    range,
    timeZone: formats.timeZone,
  });
  const moved = moves.moved;
  return (
    <EntryActionsProvider workspaceId={workspaceId} role={role}>
      {view === 'list' && canShareForReview(role) ? (
        <SelectionProvider>
          <CalendarContent {...props} mover={mover} />
        </SelectionProvider>
      ) : (
        <CalendarContent {...props} mover={mover} />
      )}
      <p id={HINT_ID.move} hidden>
        {calendarText.calendar_move_hint()}
      </p>
      <p id={HINT_ID.copy} hidden>
        {calendarText.calendar_copy_hint()}
      </p>
      {copier.copy === null ? null : (
        <CopyOffer copy={copier.copy} formats={formats} onClose={copier.close} />
      )}
      <UndoNotice
        workspaceId={workspaceId}
        moved={moved}
        when={moved === null ? '' : formats.stamp.format(new Date(moved.at))}
        onUndo={(notice) => void moves.undo(notice)}
        onDismiss={moves.dismiss}
      />
      <CalendarCompose workspaceId={workspaceId} role={role} />
    </EntryActionsProvider>
  );
}

function CalendarContent({
  workspaceId,
  role,
  view,
  range,
  current,
  now,
  clock,
  formats,
  filter,
  mover,
}: BodyProps & { readonly mover: Mover }) {
  const client = useApiClient();
  useEffect(() => mover.restoreFocus());
  const posts = useQuery({
    ...postsRangeQuery(client, workspaceId, range, filter),
    refetchInterval: (query) => calendarPollDelay(query.state.data?.items, Date.now()),
  });
  const drafts = useQuery(draftsQuery(client, workspaceId, filter));
  const channels = useQuery({ ...channelsQuery(client, workspaceId), select: channelsById });
  const items = posts.data?.items;
  const entries = useMemo(() => byDay(items ?? [], formats.timeZone), [items, formats.timeZone]);
  const draftItems = drafts.data?.items;
  const listed = useMemo(
    () => [...(items ?? []), ...(draftItems ?? [])].map(idOf),
    [items, draftItems],
  );
  if (posts.data === undefined) {
    return posts.isError ? (
      <LoadFailed />
    ) : (
      <p className="px-4 text-muted-foreground text-sm md:px-6">{m.loading()}</p>
    );
  }
  const nothing = posts.data.items.length === 0 && drafts.data?.items.length === 0;
  const filtered = [filter.tag, filter.brand, filter.group].some((id) => id !== undefined);
  if (view === 'list' && !filtered && nothing) {
    return <EmptyState />;
  }
  const grid = {
    days: range.days,
    entries,
    formats,
    channels: channels.data ?? NO_CHANNELS,
    current,
    now,
    clock,
    mover,
  };
  return (
    <>
      {posts.data.truncated ? (
        <p role="status" className="mx-4 mb-4 rounded-lg bg-secondary px-4 py-3 text-sm md:mx-6">
          {calendarText.calendar_truncated()}
        </p>
      ) : null}
      <Grid view={view} {...grid} />
      {view === 'list' ? <PruneSelection listed={listed} /> : null}
      {view === 'list' ? (
        <DraftsSection drafts={drafts} dated={entries} formats={formats} role={role} />
      ) : null}
    </>
  );
}

function LoadFailed() {
  return (
    <p role="alert" className="px-4 text-destructive text-sm md:px-6">
      {calendarText.calendar_load_failed()}
    </p>
  );
}

function Grid({ view, ...grid }: GridProps & { readonly view: CalendarView }) {
  switch (view) {
    case 'day':
      return <DayView {...grid} />;
    case 'week':
      return <WeekView {...grid} />;
    case 'month':
      return <MonthGrid {...grid} />;
    case 'list':
      return <ListView {...grid} />;
  }
}

function DraftsSection({
  drafts,
  dated,
  formats,
  role,
}: {
  readonly drafts: UseQueryResult<PostList>;
  readonly dated: GridProps['entries'];
  readonly formats: Formats;
  readonly role: string;
}) {
  const shown = useMemo(
    () => new Set([...dated.values()].flat().map((entry) => entry.post.id)),
    [dated],
  );
  if (drafts.data !== undefined) {
    const items = drafts.data.items.filter((post) => !shown.has(post.id));
    return <Drafts items={items} formats={formats} role={role} />;
  }
  return drafts.isError ? <LoadFailed /> : null;
}
